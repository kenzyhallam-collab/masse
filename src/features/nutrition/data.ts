import { db, getMeta, setMeta } from '../../db/db';
import { getProfile } from '../../db/profile';
import type { FoodEntry, Plan } from '../../db/types';
import { addDays, diffDays, parseDay, toDay } from '../../core/dates';
import { uid } from '../../core/format';
import { generatePlan, swapDish, type PlanOptions } from './planner';
import { estimateLeftovers } from './shopping';

/** Dimanche du prochain batch (aujourd'hui si on est dimanche). */
export function nextBatchDay(today: string = toDay()): string {
  const wd = parseDay(today).getDay();
  return wd === 0 ? today : addDays(today, 7 - wd);
}

/** Planning qui couvre ce jour (le lendemain du batch jusqu'au dernier jour). */
export function planCovering(plans: Plan[], day: string): Plan | undefined {
  return plans
    .filter((p) => {
      const d = diffDays(p.batchDay, day);
      return d >= 1 && d <= p.days;
    })
    .sort((a, b) => b.batchDay.localeCompare(a.batchDay))[0];
}

// ---------- Préférences ----------

export interface RecipePrefs {
  liked: string[];
  excluded: string[];
}

export async function getPrefs(): Promise<RecipePrefs> {
  return (await getMeta<RecipePrefs>('recipePrefs')) ?? { liked: [], excluded: [] };
}

async function togglePref(key: keyof RecipePrefs, id: string) {
  const prefs = await getPrefs();
  const list = new Set(prefs[key]);
  if (list.has(id)) list.delete(id);
  else list.add(id);
  await setMeta('recipePrefs', { ...prefs, [key]: [...list] });
}

export const toggleLiked = (id: string) => togglePref('liked', id);
export const toggleExcluded = (id: string) => togglePref('excluded', id);

export async function getPantry(): Promise<string[]> {
  return (await getMeta<string[]>('pantry')) ?? [];
}

export async function togglePantry(id: string): Promise<void> {
  const set = new Set(await getPantry());
  if (set.has(id)) set.delete(id);
  else set.add(id);
  await setMeta('pantry', [...set]);
}

export const clearPantry = () => setMeta('pantry', []);

// ---------- Plannings ----------

export async function planOptions(batchDay: string, days: number, dishes: number, seed: number): Promise<PlanOptions> {
  const [profile, prefs, pantry, prev] = await Promise.all([
    getProfile(),
    getPrefs(),
    getPantry(),
    db.plans.where('batchDay').equals(addDays(batchDay, -7)).first(),
  ]);
  return {
    profile,
    batchDay,
    days,
    dishes,
    seed,
    excluded: new Set(prefs.excluded),
    liked: new Set(prefs.liked),
    pantry: new Set(pantry),
    recent: prev?.dishes.map((d) => d.recipeId),
    leftovers: prev ? estimateLeftovers(prev, profile) : undefined,
  };
}

export async function savePlan(plan: Plan): Promise<void> {
  const existing = await db.plans.where('batchDay').equals(plan.batchDay).first();
  await db.plans.put(existing?.id ? { ...plan, id: existing.id } : { ...plan, id: undefined });
}

const newSeed = () => Math.floor(Math.random() * 1_000_000_000);

export async function createPlan(batchDay: string, days: number, dishes: number): Promise<void> {
  // laisse l'écran afficher « Je prépare ton planning… » avant le calcul
  await new Promise((r) => setTimeout(r, 30));
  const plan = generatePlan(await planOptions(batchDay, days, dishes, newSeed()));
  await savePlan(plan);
}

export async function swapPlanDish(plan: Plan, index: number): Promise<void> {
  await new Promise((r) => setTimeout(r, 30));
  const o = await planOptions(plan.batchDay, plan.days, plan.dishesCount, newSeed());
  await savePlan(swapDish(plan, index, o));
}

export const deletePlan = (id: number) => db.plans.delete(id);

async function updatePlan(batchDay: string, fn: (p: Plan) => void): Promise<void> {
  await db.transaction('rw', db.plans, async () => {
    const plan = await db.plans.where('batchDay').equals(batchDay).first();
    if (!plan) return;
    fn(plan);
    await db.plans.put(plan);
  });
}

const toggleIn = (list: string[], key: string) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);

export const toggleShopItem = (batchDay: string, key: string) =>
  updatePlan(batchDay, (p) => {
    p.checked = toggleIn(p.checked, key);
  });

export const uncheckAll = (batchDay: string) =>
  updatePlan(batchDay, (p) => {
    p.checked = [];
  });

export const addCustomItem = (batchDay: string, label: string) =>
  updatePlan(batchDay, (p) => {
    p.custom = [...p.custom, { id: `perso-${uid()}`, label }];
  });

export const removeCustomItem = (batchDay: string, id: string) =>
  updatePlan(batchDay, (p) => {
    p.custom = p.custom.filter((c) => c.id !== id);
    p.checked = p.checked.filter((k) => k !== id);
  });

export const toggleSessionStep = (batchDay: string, id: string) =>
  updatePlan(batchDay, (p) => {
    p.sessionDone = toggleIn(p.sessionDone, id);
  });

// ---------- Journal des repas ----------

export async function addFood(e: Omit<FoodEntry, 'id' | 'at'>): Promise<void> {
  await db.foodLog.add({ ...e, kcal: Math.round(e.kcal), prot: Math.round(e.prot), at: new Date().toISOString() });
}

export const removeFood = (id: number) => db.foodLog.delete(id);

/** Coche / décoche un repas prévu (déjeuner du batch, gainer, dessert…). */
export async function togglePlanned(e: Omit<FoodEntry, 'id' | 'at'> & { planKey: string }): Promise<boolean> {
  const existing = await db.foodLog.where('planKey').equals(e.planKey).first();
  if (existing?.id) {
    await db.foodLog.delete(existing.id);
    return false;
  }
  await addFood(e);
  return true;
}
