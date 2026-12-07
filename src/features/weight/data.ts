import { db } from '../../db/db';
import { getProfile, saveProfile } from '../../db/profile';
import type { Adjustment } from '../../db/types';
import { addDays, toDay } from '../../core/dates';
import { computeTargets } from '../../core/targets';
import { decideWeek, phaseWeeks, weekStats } from './logic';

export async function saveWeight(day: string, kg: number): Promise<void> {
  await db.transaction('rw', db.weights, async () => {
    const existing = await db.weights.where('day').equals(day).first();
    if (existing?.id) await db.weights.update(existing.id, { kg, createdAt: new Date().toISOString() });
    else await db.weights.add({ day, kg, createdAt: new Date().toISOString() });
  });
}

export const deleteWeight = (id: number) => db.weights.delete(id);

let running: Promise<Adjustment[]> | null = null;

/**
 * Bilan des semaines terminées qui n'en ont pas encore (à lancer à l'ouverture de l'appli).
 * Met à jour le poids de référence (moyenne de la semaine) et applique les ajustements.
 */
export function runWeeklyCheck(today: string = toDay()): Promise<Adjustment[]> {
  if (!running) {
    running = doRun(today).finally(() => {
      running = null;
    });
  }
  return running;
}

async function doRun(today: string): Promise<Adjustment[]> {
  const p0 = await getProfile();
  if (!p0.onboarded) return [];
  const { baseline, weeks } = phaseWeeks(p0);
  const created: Adjustment[] = [];
  for (const week of [baseline, ...weeks]) {
    if (addDays(week, 6) >= today) break; // semaine pas finie
    if (await db.adjustments.where('week').equals(week).first()) continue;
    const entries = await db.weights.toArray();
    const stat = weekStats(entries, week);
    if (stat.avg !== null && stat.count >= 2) await saveProfile({ weightKg: stat.avg });
    const p = await getProfile();
    const history = await db.adjustments.orderBy('week').toArray();
    const before = computeTargets(p).kcal;
    const d = decideWeek(week, entries, p, history, before);
    if (d.delta) await saveProfile({ kcalAdjust: p.kcalAdjust + d.delta });
    const rec: Adjustment = { week, at: new Date().toISOString(), ...d, kcalBefore: before, kcalAfter: before + d.delta };
    try {
      await db.adjustments.add(rec);
      created.push(rec);
    } catch {
      // déjà enregistré par un autre onglet : on annule l'ajustement en double
      if (d.delta) await saveProfile({ kcalAdjust: p.kcalAdjust });
    }
  }
  return created;
}

/** Annule le dernier ajustement (si tu n'es pas d'accord). */
export async function undoAdjustment(id: number): Promise<void> {
  const a = await db.adjustments.get(id);
  if (!a || a.undone || !a.delta) return;
  const p = await getProfile();
  await saveProfile({ kcalAdjust: p.kcalAdjust - a.delta });
  await db.adjustments.update(id, { undone: true });
}
