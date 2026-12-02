// Liste de courses : additionne les ingrédients du planning (plats du batch, desserts,
// collations, lait du gainer), déduit ce que tu as déjà et les restes probables de la
// semaine précédente, puis convertit en paquets à acheter, avec un prix estimé.

import type { Plan, Profile } from '../../db/types';
import { fmtEuro } from '../../core/format';
import { AISLES, ingredient, type Aisle, type Ingredient, type Pack } from './ingredients';
import { fmtQty, pricePerGram, scaleRecipe } from './nutrition';
import { choosePacks, keepsAWeek } from './packs';
import { dishLines } from './planner';
import { RECIPES_BY_ID } from './recipes';

export { choosePacks } from './packs';

export interface ShopLine {
  key: string;
  label: string;
  aisle: Aisle;
  /** quantité nécessaire, lisible (« 650 g », « 14 œufs ») */
  needText: string;
  /** quoi acheter (« 1 paquet de 1 kg ») */
  buyText: string;
  price: number;
  stock: boolean;
  halal: boolean;
  /** déjà chez toi (coché dans « Mon frigo ») */
  have: boolean;
  /** couvert par les restes de la semaine dernière */
  leftover?: string;
  note?: string;
  /** recettes qui utilisent cet ingrédient */
  usedIn: string[];
}

export interface ShoppingList {
  lines: ShopLine[];
  /** à payer cette semaine (hors placard et hors ce que tu as déjà) */
  total: number;
  /** placard (huile, épices…) à n'acheter qu'une fois */
  stockTotal: number;
  /** valeur de ce qui sera réellement mangé cette semaine (le reste te servira plus tard) */
  usedValue: number;
  gainerGrams: number;
}

function buyText(items: { pack: Pack; count: number }[]): string {
  return items.map((i) => (i.count > 1 ? `${i.count} × ${i.pack.label}` : i.pack.label)).join(' + ');
}

function needText(ing: Ingredient, grams: number): string {
  if (ing.unit === 'piece') {
    const n = grams / (ing.pieceG ?? 1);
    const rounded = n < 3 ? Math.round(n * 2) / 2 : Math.ceil(n - 0.05);
    return fmtQty(ing, Math.max(0.5, rounded));
  }
  return fmtQty({ ...ing, spoonG: undefined }, grams);
}

/** Besoins en grammes par ingrédient (0 = « un peu », pour les épices), et recettes concernées. */
export function planNeeds(plan: Plan, p: Profile) {
  const grams = new Map<string, number>();
  const used = new Map<string, Set<string>>();
  const add = (id: string, g: number, recipeName?: string) => {
    grams.set(id, (grams.get(id) ?? 0) + g);
    if (recipeName) {
      if (!used.has(id)) used.set(id, new Set());
      used.get(id)!.add(recipeName);
    }
  };
  for (const dish of plan.dishes) {
    const name = RECIPES_BY_ID[dish.recipeId].name;
    for (const l of dishLines(dish)) add(l.id, l.grams, name);
  }
  for (const e of plan.extras) {
    const r = RECIPES_BY_ID[e.recipeId];
    for (const l of scaleRecipe(r, 1 / r.servings, false)) add(l.id, l.grams, r.name);
  }
  add('lait', p.gainerMilkMl * plan.days, 'Gainer');
  add('gainer', p.gainerDoseG * plan.days, 'Gainer');
  return { grams, used };
}

/** Restes probables d'un planning (si tu as acheté ce que la liste disait). */
export function estimateLeftovers(plan: Plan, p: Profile): Map<string, number> {
  const { grams } = planNeeds(plan, p);
  const left = new Map<string, number>();
  for (const [id, g] of grams) {
    const ing = ingredient(id);
    if (g <= 0 || ing.stock || !keepsAWeek(ing)) continue;
    let rest = choosePacks(ing, g).bought - g;
    if (id === 'lait') rest = Math.floor(rest / 1000) * 1000; // seules les briques non ouvertes se gardent
    if (rest > 0) left.set(id, rest);
  }
  return left;
}

export function buildShopping(plan: Plan, p: Profile, pantry: ReadonlySet<string>, previous?: Plan): ShoppingList {
  const { grams, used } = planNeeds(plan, p);
  const leftovers = previous ? estimateLeftovers(previous, p) : new Map<string, number>();
  const lines: ShopLine[] = [];
  let total = 0;
  let stockTotal = 0;
  let usedValue = 0;
  let gainerGrams = 0;
  for (const [id, g] of grams) {
    const ing = ingredient(id);
    if (id === 'gainer') {
      gainerGrams = Math.round(g);
      continue;
    }
    const have = pantry.has(id);
    const isText = g <= 0; // épices : « un peu »
    const left = leftovers.get(id) ?? 0;
    const net = isText ? 0 : Math.max(0, g - left);
    const coveredByLeftover = !isText && left > 0 && net <= g * 0.05;
    const { items, price } = isText
      ? { items: ing.packs.slice(0, 1).map((pack) => ({ pack, count: 1 })), price: ing.packs[0]?.price ?? 0 }
      : coveredByLeftover
        ? { items: [], price: 0 }
        : choosePacks(ing, net);
    if (!have && !coveredByLeftover) {
      if (ing.stock) stockTotal += price;
      else total += price;
    }
    if (!ing.stock && !isText) usedValue += g * pricePerGram(ing);
    lines.push({
      key: id,
      label: ing.shopName ?? ing.name.charAt(0).toUpperCase() + ing.name.slice(1),
      aisle: ing.aisle,
      needText: isText ? 'un peu' : needText(ing, g),
      buyText: coveredByLeftover ? 'rien à acheter' : buyText(items),
      price: coveredByLeftover ? 0 : price,
      stock: !!ing.stock,
      halal: !!ing.halal,
      have: have || coveredByLeftover,
      leftover: left > 0 ? `reste estimé de la semaine dernière : ${needText(ing, Math.min(left, g))}` : undefined,
      note: ing.note,
      usedIn: [...(used.get(id) ?? [])],
    });
  }
  const order = new Map(AISLES.map((a, i) => [a.id, i]));
  lines.sort((a, b) => order.get(a.aisle)! - order.get(b.aisle)! || a.label.localeCompare(b.label, 'fr'));
  const r2 = (x: number) => Math.round(x * 100) / 100;
  return { lines, total: r2(total), stockTotal: r2(stockTotal), usedValue: r2(usedValue), gainerGrams };
}

/** Texte à partager (Notes, SMS…). */
export function shoppingText(list: ShoppingList, plan: Plan, title: string): string {
  const out: string[] = [title, ''];
  for (const aisle of AISLES) {
    const items = list.lines.filter((l) => l.aisle === aisle.id && !l.have);
    if (!items.length) continue;
    out.push(`${aisle.emoji} ${aisle.label}`);
    for (const l of items) out.push(`${plan.checked.includes(l.key) ? '✅' : '▫️'} ${l.label}${l.halal ? ' (halal)' : ''} : ${l.buyText}`);
    out.push('');
  }
  if (plan.custom.length) {
    out.push('📝 Autres');
    for (const c of plan.custom) out.push(`${plan.checked.includes(c.id) ? '✅' : '▫️'} ${c.label}`);
    out.push('');
  }
  out.push(`Total estimé : ${fmtEuro(list.total)} (+ placard ${fmtEuro(list.stockTotal)} si tu n'as rien)`);
  return out.join('\n');
}
