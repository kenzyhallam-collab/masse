// Génération automatique du planning du batch cooking du dimanche.
// Principe : on choisit les plats parmi la banque (budget, variété, goûts, ce que tu as),
// on règle la taille des portions pour atteindre l'objectif calorique, on répartit
// les boîtes sur la semaine (frigo 3 jours max, le reste au congélateur).

import type { MealSlot, Plan, PlanDish, PlanExtra, PlanMeal, Profile } from '../../db/types';
import { addDays } from '../../core/dates';
import { computeTargets, gainerServing } from '../../core/targets';
import { ingredient } from './ingredients';
import {
  checkRecipe,
  keyIngredients,
  linesMacros,
  portionCost,
  portionMacros,
  pricePerGram,
  scaleRecipe,
  type ScaledLine,
} from './nutrition';
import { choosePacks } from './packs';
import { RECIPES, RECIPES_BY_ID, type Recipe } from './recipes';

/** Nombre de boîtes que tient le congélateur, selon la taille déclarée. */
export const FREEZER_CAPACITY = { petit: 6, moyen: 12, grand: 24 } as const;
const DINNER_MAX = 1150;
/** au-delà de ×1,25, on n'agrandit plus tout le plat (×1,15) : on ajoute du féculent */
const MAX_WHOLE_FACTOR = 1.25;
const BOOSTED_FACTOR = 1.15;
const STARCH_BOOST = ['riz', 'pates', 'semoule'];

export function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: readonly T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const mean = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);

export interface PlanOptions {
  profile: Profile;
  batchDay: string;
  days: number;
  dishes: number;
  seed: number;
  /** recettes que tu as retirées */
  excluded?: ReadonlySet<string>;
  liked?: ReadonlySet<string>;
  /** ingrédients que tu as déjà */
  pantry?: ReadonlySet<string>;
  /** recettes de la semaine précédente (pour varier) */
  recent?: readonly string[];
  /** restes probables de la semaine précédente (g par ingrédient) */
  leftovers?: ReadonlyMap<string, number>;
}

export function planDays(batchDay: string, days: number): string[] {
  return Array.from({ length: days }, (_, i) => addDays(batchDay, i + 1));
}

export function allowedRecipes(p: Profile, excluded?: ReadonlySet<string>): Recipe[] {
  return RECIPES.filter((r) => checkRecipe(r, p, excluded).ok);
}

/**
 * Répartition de la journée : déjeuner léger, dîner copieux, gainer, dessert.
 * Si le dîner dépasse ~1 150 kcal, on ajoute la collation la moins chère qui convient.
 */
export function mealTargets(p: Profile, dessertAvg: number, collations: Recipe[] = []) {
  const total = computeTargets(p).kcal;
  const gainer = gainerServing(p).kcal;
  const rest = total - gainer - dessertAvg;
  const lunch = p.lightLunch ? clamp(rest * 0.36, 550, 750) : clamp(rest * 0.45, 600, 950);
  let dinner = rest - lunch;
  let collation: Recipe | undefined;
  if (dinner > DINNER_MAX) {
    const options = [...collations].sort((a, b) => portionCost(a) - portionCost(b));
    collation =
      options.find((c) => dinner - portionMacros(c).kcal >= 750) ??
      options.find((c) => dinner - portionMacros(c).kcal >= 600);
    if (collation) dinner -= portionMacros(collation).kcal;
  }
  let gap = 0;
  if (dinner > DINNER_MAX + 100) {
    gap = dinner - DINNER_MAX;
    dinner = DINNER_MAX;
  }
  dinner = Math.max(dinner, 500);
  return { total, gainer, lunch: Math.round(lunch), dinner: Math.round(dinner), gap: Math.round(gap), collation };
}

// ---------- Desserts et collations ----------

function pickDesserts(days: string[], desserts: Recipe[], liked: ReadonlySet<string> | undefined, rand: () => number): PlanExtra[] {
  if (!desserts.length) return [];
  const pref = desserts.filter((r) => r.favorite || liked?.has(r.id));
  const others = desserts.filter((r) => !pref.includes(r));
  const seq = [...shuffle(pref, rand), ...shuffle(others, rand).slice(0, pref.length >= 4 ? 2 : 5)];
  // un dessert pour 2 (tiramisu, riz au lait) : on le prévoit 2 jours de suite
  const expanded = seq.flatMap((r) => Array.from({ length: Math.min(r.servings, 2) }, () => r));
  return days.map((day, i) => ({ day, recipeId: expanded[i % expanded.length].id, kind: 'dessert' as const }));
}

function collationsFor(days: string[], collation: Recipe | undefined): PlanExtra[] {
  if (!collation) return [];
  return days.map((day) => ({ day, recipeId: collation.id, kind: 'collation' as const }));
}

// ---------- Plats ----------

/** Lignes d'ingrédients d'un plat du batch (quantités totales pour toutes ses boîtes). */
export function dishLines(dish: Pick<PlanDish, 'recipeId' | 'factor' | 'portions' | 'extra'>): ScaledLine[] {
  const r = RECIPES_BY_ID[dish.recipeId];
  const lines = scaleRecipe(r, (dish.factor * dish.portions) / r.servings);
  if (dish.extra) {
    const line = lines.find((l) => l.id === dish.extra!.id);
    if (line) {
      const g = line.grams + dish.extra.grams * dish.portions;
      const rounded = g < 1000 ? Math.round(g / 10) * 10 : Math.round(g / 50) * 50;
      line.qty = rounded;
      line.grams = rounded;
    }
  }
  return lines;
}

export function buildDish(r: Recipe, role: MealSlot, portions: number, target: number): PlanDish {
  const base = portionMacros(r).kcal;
  const starch = r.ingredients.find(([id]) => STARCH_BOOST.includes(id))?.[0];
  let factor: number;
  let extra: PlanDish['extra'];
  if (r.portionStep) {
    factor = clamp(Math.round(target / base / r.portionStep) * r.portionStep, r.portionStep, 3);
  } else if (starch && target / base > MAX_WHOLE_FACTOR) {
    factor = BOOSTED_FACTOR;
    const missing = target - base * factor;
    const kcalPerGram = ingredient(starch).per100[0] / 100;
    extra = { id: starch, grams: Math.round(missing / kcalPerGram / 5) * 5 };
  } else {
    factor = Math.round(clamp(target / base, 0.6, 2.2) * 20) / 20;
  }
  const dish: PlanDish = { recipeId: r.id, role, portions, factor, extra, kcal: 0, prot: 0 };
  const m = linesMacros(dishLines(dish));
  dish.kcal = Math.round(m.kcal / portions);
  dish.prot = Math.round(m.prot / portions);
  return dish;
}

export function linesCost(lines: ScaledLine[]): number {
  return lines.reduce((c, l) => (l.ing.stock ? c : c + l.grams * pricePerGram(l.ing)), 0);
}

/** Pour chaque jour (1 = lundi après le batch), l'indice du plat. Les plats qui ne se congèlent pas passent en premier. */
export function assignSlot(dishes: Recipe[], days: number): number[] | null {
  const order = dishes
    .map((_, i) => i)
    .sort((a, b) => Number(dishes[a].freezerMonths > 0) - Number(dishes[b].freezerMonths > 0));
  const counts = dishes.map(() => 0);
  const res: number[] = [];
  for (let i = 1; i <= days; i++) {
    let best = -1;
    for (const j of order) {
      const d = dishes[j];
      if (i > d.fridgeDays && d.freezerMonths <= 0) continue;
      if (best < 0 || counts[j] < counts[best]) best = j;
    }
    if (best < 0) return null;
    counts[best]++;
    res.push(best);
  }
  return counts.some((c) => c === 0) ? null : res;
}

export function sessionMinutes(recipes: Recipe[]): number {
  const prep = recipes.reduce((s, r) => s + r.prepMin, 0);
  const active = recipes.filter((r) => !r.passive).reduce((s, r) => s + r.cookMin, 0);
  const passive = Math.max(0, ...recipes.filter((r) => r.passive).map((r) => r.cookMin));
  return prep + active + passive + 20;
}

interface Built {
  dishes: PlanDish[];
  meals: PlanMeal[];
}

function build(o: PlanOptions, lunch: Recipe[], dinner: Recipe[], t: { lunch: number; dinner: number }): Built | null {
  const days = planDays(o.batchDay, o.days);
  const dishes: PlanDish[] = [];
  const meals: PlanMeal[] = [];
  for (const [slot, list, target] of [
    ['dejeuner', lunch, t.lunch],
    ['diner', dinner, t.dinner],
  ] as const) {
    const assign = assignSlot(list, o.days);
    if (!assign) return null;
    // pas la peine de cuisiner un plat pour une seule boîte
    if (o.days >= list.length * 2 && list.some((_, j) => assign.filter((x) => x === j).length < 2)) return null;
    list.forEach((r, j) => {
      const portions = assign.filter((x) => x === j).length;
      dishes.push(buildDish(r, slot, portions, target));
    });
    assign.forEach((j, i) => {
      const r = list[j];
      meals.push({
        day: days[i],
        slot,
        recipeId: r.id,
        storage: i + 1 <= r.fridgeDays ? 'frigo' : 'congelateur',
      });
    });
  }
  meals.sort((a, b) => a.day.localeCompare(b.day) || (a.slot === 'dejeuner' ? -1 : 1));
  return { dishes, meals };
}

/** Besoins fixes de la semaine : desserts, collations et lait du gainer. */
function fixedNeeds(o: PlanOptions, extras: PlanExtra[]): Map<string, number> {
  const needs = new Map<string, number>();
  for (const e of extras) {
    const r = RECIPES_BY_ID[e.recipeId];
    for (const l of scaleRecipe(r, 1 / r.servings, false)) needs.set(l.id, (needs.get(l.id) ?? 0) + l.grams);
  }
  needs.set('lait', (needs.get('lait') ?? 0) + o.profile.gainerMilkMl * o.days);
  return needs;
}

/** Ce que tu paies en caisse (paquets entiers) et la valeur réellement mangée. */
export function weekCost(o: PlanOptions, dishes: PlanDish[], fixed: ReadonlyMap<string, number>): { cash: number; used: number } {
  const needs = new Map(fixed);
  for (const d of dishes) for (const l of dishLines(d)) needs.set(l.id, (needs.get(l.id) ?? 0) + l.grams);
  let cash = 0;
  let used = 0;
  for (const [id, g] of needs) {
    const ing = ingredient(id);
    if (ing.stock || g <= 0) continue;
    used += g * pricePerGram(ing);
    if (o.pantry?.has(id)) continue;
    const net = g - (o.leftovers?.get(id) ?? 0);
    if (net <= g * 0.05) continue;
    cash += choosePacks(ing, net).price;
  }
  return { cash, used };
}

function score(o: PlanOptions, lunch: Recipe[], dinner: Recipe[], cost: { cash: number; used: number }, rand: () => number): number {
  const all = [...lunch, ...dinner];
  let s = 0;
  const budget = o.profile.budgetWeek;
  if (cost.cash > budget) s += (cost.cash - budget) * 4;
  s += cost.cash * 0.6 + cost.used * 0.3;
  s -= new Set(all.map((r) => r.protein)).size * 4;
  s -= new Set(all.map((r) => r.cuisine)).size * 2;
  for (const group of [lunch, dinner]) {
    if (new Set(group.map((r) => r.protein)).size < group.length) s += 6;
  }
  for (const starch of ['riz', 'pates']) {
    const n = all.filter((r) => r.ingredients.some(([id]) => id === starch)).length;
    if (n > 2) s += (n - 2) * 9;
  }
  for (const r of all) {
    if (o.liked?.has(r.id)) s -= 10;
    if (o.recent?.includes(r.id)) s += 8;
    const keys = keyIngredients(r);
    if (o.pantry && keys.length) s -= (6 * keys.filter((k) => o.pantry!.has(k)).length) / keys.length;
  }
  for (const r of dinner) {
    // le soir : un plat qu'on puisse grossir avec du riz / des pâtes / de la semoule
    const boostable = r.ingredients.some(([id]) => STARCH_BOOST.includes(id));
    if (!boostable && !r.portionStep && portionMacros(r).kcal * 1.5 < DINNER_MAX) s += 8;
  }
  const minutes = sessionMinutes(all);
  if (minutes > 210) s += (minutes - 210) / 6;
  return s + rand() * 6;
}

/** Génère un planning complet. Lève une erreur s'il n'y a pas assez de recettes compatibles. */
export function generatePlan(o: PlanOptions): Plan {
  const rand = mulberry32(o.seed);
  const days = planDays(o.batchDay, o.days);
  const allowed = allowedRecipes(o.profile, o.excluded);
  const desserts = pickDesserts(days, allowed.filter((r) => r.category === 'dessert'), o.liked, rand);
  const dessertAvg = mean(desserts.map((d) => portionMacros(RECIPES_BY_ID[d.recipeId]).kcal));
  const t = mealTargets(o.profile, dessertAvg, allowed.filter((r) => r.category === 'collation'));
  const extras = [...desserts, ...collationsFor(days, t.collation)];
  const fixed = fixedNeeds(o, extras);

  const candidates = allowed.filter((r) => r.category === 'plat' && r.batch);
  const k = Math.min(o.dishes, candidates.length);
  if (k < 2) throw new Error('Pas assez de recettes compatibles avec tes réglages (allergies, goûts, matériel).');
  const nL = Math.max(1, Math.floor(k / 2));

  // le soir : jamais un plat « froid » (salade, tortilla, quiche) : c'est le repas chaud de la journée
  const dinnerPool = candidates.filter((r) => !r.cold);
  const nD = Math.min(k - nL, dinnerPool.length);
  let best: { s: number; lunch: Recipe[]; dinner: Recipe[]; built: Built } | null = null;
  for (let it = 0; it < 500; it++) {
    const dinner = shuffle(dinnerPool, rand).slice(0, nD);
    const lunch = shuffle(
      candidates.filter((r) => !dinner.includes(r)),
      rand,
    ).slice(0, nL);
    const built = build(o, lunch, dinner, t);
    if (!built) continue;
    const s = score(o, lunch, dinner, weekCost(o, built.dishes, fixed), rand);
    if (!best || s < best.s) best = { s, lunch, dinner, built };
  }
  if (!best) throw new Error('Impossible de répartir les plats sur la semaine : essaie moins de jours ou plus de plats.');

  return {
    batchDay: o.batchDay,
    days: o.days,
    dishesCount: k,
    seed: o.seed,
    createdAt: new Date().toISOString(),
    dishes: best.built.dishes,
    meals: best.built.meals,
    extras,
    targets: { kcal: t.total, lunch: t.lunch, dinner: t.dinner, gainer: t.gainer, gap: t.gap },
    checked: [],
    custom: [],
    sessionDone: [],
  };
}

/** Remplace un plat du planning par la meilleure autre recette possible. */
export function swapDish(plan: Plan, index: number, o: PlanOptions): Plan {
  const rand = mulberry32(o.seed);
  const current = plan.dishes.map((d) => RECIPES_BY_ID[d.recipeId]);
  const role = plan.dishes[index].role;
  const t = { lunch: plan.targets.lunch, dinner: plan.targets.dinner };
  const fixed = fixedNeeds({ ...o, days: plan.days }, plan.extras);
  const candidates = allowedRecipes(o.profile, o.excluded).filter(
    (r) => r.category === 'plat' && r.batch && !current.some((c) => c.id === r.id) && (role === 'dejeuner' || !r.cold),
  );
  let best: { s: number; built: Built } | null = null;
  for (const r of candidates) {
    const next = [...current];
    next[index] = r;
    const lunch = next.filter((_, i) => plan.dishes[i].role === 'dejeuner');
    const dinner = next.filter((_, i) => plan.dishes[i].role === 'diner');
    const built = build({ ...o, days: plan.days, batchDay: plan.batchDay }, lunch, dinner, t);
    if (!built) continue;
    const s = score(o, lunch, dinner, weekCost(o, built.dishes, fixed), rand);
    if (!best || s < best.s) best = { s, built };
  }
  if (!best) throw new Error(`Aucune autre recette possible pour ce ${role === 'dejeuner' ? 'déjeuner' : 'dîner'}.`);
  return { ...plan, seed: o.seed, dishes: best.built.dishes, meals: best.built.meals, sessionDone: [], checked: [] };
}

// ---------- Lecture du planning ----------

export function dishFor(plan: Plan, recipeId: string, slot: MealSlot): PlanDish | undefined {
  return plan.dishes.find((d) => d.recipeId === recipeId && d.role === slot);
}

export interface DayPlan {
  lunch?: PlanMeal & { dish?: PlanDish };
  dinner?: PlanMeal & { dish?: PlanDish };
  dessert?: PlanExtra;
  collation?: PlanExtra;
}

export function dayPlan(plan: Plan, day: string): DayPlan {
  const meal = (slot: MealSlot) => {
    const m = plan.meals.find((x) => x.day === day && x.slot === slot);
    return m ? { ...m, dish: dishFor(plan, m.recipeId, slot) } : undefined;
  };
  return {
    lunch: meal('dejeuner'),
    dinner: meal('diner'),
    dessert: plan.extras.find((e) => e.day === day && e.kind === 'dessert'),
    collation: plan.extras.find((e) => e.day === day && e.kind === 'collation'),
  };
}

export function extraMacros(e: PlanExtra) {
  return portionMacros(RECIPES_BY_ID[e.recipeId]);
}

/** Estimation de la journée prévue : déjeuner + dîner + gainer + dessert + collation. */
export function dayEstimate(plan: Plan, day: string, p: Profile): { kcal: number; prot: number } {
  const d = dayPlan(plan, day);
  const g = gainerServing(p);
  let kcal = g.kcal;
  let prot = g.prot;
  for (const m of [d.lunch, d.dinner]) {
    if (m?.dish) {
      kcal += m.dish.kcal;
      prot += m.dish.prot;
    }
  }
  for (const e of [d.dessert, d.collation]) {
    if (e) {
      const m = extraMacros(e);
      kcal += m.kcal;
      prot += m.prot;
    }
  }
  return { kcal: Math.round(kcal), prot: Math.round(prot) };
}

export function planStats(plan: Plan, p: Profile) {
  const days = planDays(plan.batchDay, plan.days);
  const est = days.map((d) => dayEstimate(plan, d, p));
  const fridgeBoxes = plan.meals.filter((m) => m.storage === 'frigo').length;
  const freezerBoxes = plan.meals.length - fridgeBoxes;
  return {
    avgKcal: Math.round(mean(est.map((e) => e.kcal))),
    avgProt: Math.round(mean(est.map((e) => e.prot))),
    fridgeBoxes,
    freezerBoxes,
    boxes: plan.meals.length,
    freezerCapacity: FREEZER_CAPACITY[p.freezer],
    tupperware: p.tupperware,
    minutes: sessionMinutes([
      ...plan.dishes.map((d) => RECIPES_BY_ID[d.recipeId]),
      ...[...new Set(plan.extras.map((e) => e.recipeId))].map((id) => RECIPES_BY_ID[id]).filter((r) => r.batch),
    ]),
  };
}

/** Rappels « sors-le du congélateur » : la veille au soir de chaque repas congelé. */
export function thawReminders(plan: Plan, day: string): PlanMeal[] {
  const tomorrow = addDays(day, 1);
  return plan.meals.filter((m) => m.day === tomorrow && m.storage === 'congelateur');
}
