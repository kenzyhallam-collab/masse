import type { Profile } from '../../db/types';
import { fmtCount, fmtNum, normalizeSearch } from '../../core/format';
import { ingredient, type Ingredient } from './ingredients';
import type { Recipe, RecipeIngredient } from './recipes';

export interface Macros {
  kcal: number;
  prot: number;
  carbs: number;
  fat: number;
}

const ZERO: Macros = { kcal: 0, prot: 0, carbs: 0, fat: 0 };

export function addMacros(a: Macros, b: Macros): Macros {
  return { kcal: a.kcal + b.kcal, prot: a.prot + b.prot, carbs: a.carbs + b.carbs, fat: a.fat + b.fat };
}

export function scaleMacros(m: Macros, k: number): Macros {
  return { kcal: m.kcal * k, prot: m.prot * k, carbs: m.carbs * k, fat: m.fat * k };
}

export function macrosOf(id: string, grams: number): Macros {
  const [kcal, prot, carbs, fat] = ingredient(id).per100;
  const r = grams / 100;
  return { kcal: kcal * r, prot: prot * r, carbs: carbs * r, fat: fat * r };
}

/** Grammes d'une ligne de recette (pièces converties en grammes). */
export function lineGrams(line: RecipeIngredient): number {
  const [id, qty] = line;
  if (typeof qty !== 'number') return 0;
  const ing = ingredient(id);
  return ing.unit === 'piece' ? qty * (ing.pieceG ?? 0) : qty;
}

/** Valeurs d'une portion « standard » (facteur 1). */
export function portionMacros(r: Recipe, factor = 1): Macros {
  const total = r.ingredients.reduce((acc, line) => addMacros(acc, macrosOf(line[0], lineGrams(line))), ZERO);
  return scaleMacros(total, factor / r.servings);
}

// ---------- Quantités mises à l'échelle ----------

export interface ScaledLine {
  id: string;
  ing: Ingredient;
  /** nombre de pièces, ou grammes / ml */
  qty: number;
  grams: number;
  /** quantité en texte (épices : « 2 c. à café ») */
  text?: string;
  note?: string;
}

function roundPieces(ing: Ingredient, raw: number): number {
  // œufs, tortillas, biscuits, tranches, gousses, cubes : à l'unité
  const whole = ['oeuf', 'tortilla', 'boudoirs', 'petits-beurre', 'pain-de-mie', 'ail', 'bouillon', 'sucre-vanille'];
  if (whole.includes(ing.id)) return Math.max(1, Math.round(raw));
  const step = ing.id === 'citron' ? 0.25 : 0.5;
  return Math.max(step, Math.round(raw / step) * step);
}

function roundGrams(raw: number): number {
  if (raw < 20) return Math.max(1, Math.round(raw));
  if (raw < 100) return Math.round(raw / 5) * 5;
  if (raw < 1000) return Math.round(raw / 10) * 10;
  return Math.round(raw / 50) * 50;
}

/** « 2 c. à café » × 1,5 → « 3 c. à café » */
export function scaleText(text: string, k: number): string {
  if (Math.abs(k - 1) < 0.05) return text;
  const m = text.match(/^(½|\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (!m) return text;
  const n = m[1] === '½' ? 0.5 : Number(m[1].replace(',', '.'));
  const v = Math.max(0.5, Math.round(n * k * 2) / 2);
  return `${fmtCount(v)} ${m[2]}`.trim();
}

/** Ingrédients d'une recette pour `multiplier` fois la recette de base, arrondis à des quantités pratiques. */
export function scaleRecipe(r: Recipe, multiplier: number, round = true): ScaledLine[] {
  return r.ingredients.map(([id, qty, note]) => {
    const ing = ingredient(id);
    if (typeof qty !== 'number') return { id, ing, qty: 0, grams: 0, text: scaleText(qty, multiplier), note };
    const raw = qty * multiplier;
    if (ing.unit === 'piece') {
      const pieces = round ? roundPieces(ing, raw) : raw;
      return { id, ing, qty: pieces, grams: pieces * (ing.pieceG ?? 0), note };
    }
    const g = round ? roundGrams(raw) : raw;
    return { id, ing, qty: g, grams: g, note };
  });
}

export function linesMacros(lines: ScaledLine[]): Macros {
  return lines.reduce((acc, l) => addMacros(acc, macrosOf(l.id, l.grams)), ZERO);
}

/** Texte lisible d'une quantité : « 2 œufs », « 1 ½ oignon », « 3 c. à soupe », « 450 g », « 1,2 kg », « 300 ml ». */
export function fmtQty(ing: Ingredient, qty: number): string {
  if (ing.unit === 'piece') {
    const label = qty >= 2 ? (ing.plural ?? ing.name) : ing.name;
    return `${fmtCount(qty)} ${label}`;
  }
  if (ing.spoonG && qty <= ing.spoonG * 8) {
    const spoons = Math.max(0.5, Math.round((qty / ing.spoonG) * 2) / 2);
    return `${fmtCount(spoons)} c. à soupe`;
  }
  if (ing.unit === 'ml') return qty >= 1000 ? `${fmtNum(qty / 1000, 2)} L` : `${Math.round(qty)} ml`;
  return qty >= 1000 ? `${fmtNum(qty / 1000, 2)} kg` : `${Math.round(qty)} g`;
}

/** « 530 g (≈ 2 boîtes) » pour les conserves. */
export function fmtLine(l: ScaledLine): string {
  if (l.text) return l.text;
  let s = fmtQty(l.ing, l.qty);
  const pack = l.ing.packs[0];
  if (l.ing.unit !== 'piece' && pack && /^boîte/.test(pack.label) && l.ing.packs.length === 1) {
    const n = Math.round((l.grams / pack.size) * 2) / 2;
    if (n >= 0.5) s += ` (≈ ${fmtCount(n)} boîte${n > 1 ? 's' : ''})`;
  }
  return s;
}

const elide = (name: string) => (/^([aeiouyéèêœ]|huile|herbes)/i.test(name) ? 'd’' : 'de ');

/** Phrase complète : « 450 g de blanc de poulet », « 3 c. à soupe d’huile », « 2 œufs », « 2 c. à café de cumin ». */
export function describeLine(l: ScaledLine): string {
  const name = l.ing.name;
  const note = l.note ? ` (${l.note})` : '';
  if (l.text) {
    return normalizeSearch(l.text).includes(normalizeSearch(name)) ? l.text : `${l.text} ${elide(name)}${name}`;
  }
  if (l.ing.unit === 'piece') return `${fmtQty(l.ing, l.qty)}${note}`;
  const qty = fmtLine(l);
  const m = qty.match(/^(.*?)( \(≈ .*\))?$/);
  return `${m?.[1] ?? qty} ${elide(name)}${name}${m?.[2] ?? ''}${note}`;
}

// ---------- Coûts ----------

export function pricePerGram(ing: Ingredient): number {
  if (!ing.packs.length) return 0;
  return Math.min(...ing.packs.map((p) => p.price / p.size));
}

/** Coût d'une portion standard (hors placard : huile, épices…). */
export function portionCost(r: Recipe): number {
  let c = 0;
  for (const line of r.ingredients) {
    const ing = ingredient(line[0]);
    if (ing.stock) continue;
    c += lineGrams(line) * pricePerGram(ing);
  }
  return c / r.servings;
}

// ---------- Ce que tu peux manger ----------

export interface RecipeCheck {
  ok: boolean;
  reasons: string[];
  /** ingrédients que tu n'aimes pas mais qu'on peut retirer (oignon, ail, épices…) */
  removable: string[];
}

function ingredientText(ing: Ingredient): string {
  return normalizeSearch([ing.name, ing.shopName ?? '', ...(ing.keywords ?? [])].join(' '));
}

function matchesToken(text: string, token: string): boolean {
  if (!token) return false;
  if (text.includes(token)) return true;
  return token.length > 4 && token.endsWith('s') && text.includes(token.slice(0, -1));
}

const EQUIPMENT_LABEL: Record<string, string> = {
  four: 'un four',
  microondes: 'un micro-ondes',
  mixeur: 'un mixeur',
  plaques: 'des plaques de cuisson',
};

export function checkRecipe(r: Recipe, p: Profile, excluded: ReadonlySet<string> = new Set()): RecipeCheck {
  const reasons: string[] = [];
  const removable = new Set<string>();
  if (excluded.has(r.id)) reasons.push('Tu l’as retirée de tes recettes');
  for (const eq of r.equipment ?? []) {
    if (!p.kitchen[eq]) reasons.push(`Il faut ${EQUIPMENT_LABEL[eq]}`);
  }
  const ings = r.ingredients.map(([id]) => ingredient(id));
  for (const allergy of p.allergies) {
    const t = normalizeSearch(allergy.trim());
    const hit = ings.find(
      (ing) => (ing.allergens ?? []).some((a) => a.includes(t) || t.includes(a)) || matchesToken(ingredientText(ing), t),
    );
    if (hit) reasons.push(`Allergie / intolérance : ${allergy} (${hit.name})`);
  }
  for (const dislike of p.dislikes) {
    const t = normalizeSearch(dislike.trim());
    for (const ing of ings) {
      if (!matchesToken(ingredientText(ing), t)) continue;
      if (ing.optional) removable.add(ing.name);
      else reasons.push(`Contient ${ing.name} (tu n’aimes pas)`);
    }
  }
  return { ok: reasons.length === 0, reasons: [...new Set(reasons)], removable: [...removable] };
}

/** Ingrédients « importants » d'une recette (hors épices, huile, sel…), pour « Ce que j'ai ». */
export function keyIngredients(r: Recipe): string[] {
  return [...new Set(r.ingredients.map(([id]) => id))].filter((id) => {
    const ing = ingredient(id);
    return !ing.optional && ing.aisle !== 'placard' && ing.aisle !== 'complements';
  });
}
