// Analyse de la progression muscu, séance après séance.

import type { Exercise, Muscle, Workout } from '../../db/types';
import { addDays, weekStart } from '../../core/dates';
import { doneSets, effLoad, historyFor, isStagnating, perf, recordFlags, type ExSession } from '../workouts/stats';

export interface ExerciseProgress {
  ex: Exercise;
  sessions: ExSession[];
  /** valeur suivie par séance : 1RM estimé (kg) ou total de reps (poids du corps) */
  values: number[];
  unit: 'kg' | 'reps';
  first: number;
  last: number;
  best: number;
  /** évolution entre la 1re et la dernière séance de la période (%) */
  pct: number;
  /** évolution par rapport à la séance précédente (%) */
  lastPct: number | null;
  stagnating: boolean;
  records: number;
}

const pctOf = (a: number, b: number) => (a > 0 ? ((b - a) / a) * 100 : 0);

/** Progression de chaque exercice fait au moins 2 fois depuis `from`. */
export function exerciseProgress(exercises: Exercise[], workouts: Workout[], fallbackBw: number, from?: string): ExerciseProgress[] {
  const out: ExerciseProgress[] = [];
  for (const ex of exercises) {
    const all = historyFor(ex, workouts, fallbackBw);
    const sessions = from ? all.filter((s) => s.day >= from) : all;
    if (sessions.length < 2) continue;
    const values = sessions.map((s) => Math.round(perf(ex, s) * 10) / 10);
    const first = values[0];
    const last = values[values.length - 1];
    let records = 0;
    sessions.forEach((s) => {
      const before = all.filter((x) => x.startedAt < s.startedAt);
      if (recordFlags(ex, s.sets.map((x) => ({ ...x, done: true })), before, s.bw).some(Boolean)) records++;
    });
    out.push({
      ex,
      sessions,
      values,
      unit: ex.kind === 'pdc' ? 'reps' : 'kg',
      first,
      last,
      best: Math.max(...values),
      pct: pctOf(first, last),
      lastPct: values.length >= 2 ? pctOf(values[values.length - 2], last) : null,
      stagnating: isStagnating(ex, all),
      records,
    });
  }
  return out.sort((a, b) => b.sessions.length - a.sessions.length || b.pct - a.pct);
}

/** Moyenne des progressions (en %) des exercices suivis. */
export function strengthSummary(list: ExerciseProgress[]) {
  if (!list.length) return { avgPct: 0, up: 0, flat: 0, down: 0 };
  return {
    avgPct: list.reduce((s, x) => s + x.pct, 0) / list.length,
    up: list.filter((x) => x.pct >= 1).length,
    flat: list.filter((x) => x.pct > -1 && x.pct < 1).length,
    down: list.filter((x) => x.pct <= -1).length,
  };
}

/** Volume (kg soulevés) et nombre de séries par semaine, sur les `n` dernières semaines. */
export function weeklyVolume(workouts: Workout[], exMap: Map<number, Exercise>, fallbackBw: number, today: string, n = 8) {
  const last = weekStart(today);
  return Array.from({ length: n }, (_, i) => {
    const week = addDays(last, -7 * (n - 1 - i));
    const end = addDays(week, 6);
    let tonnage = 0;
    let sets = 0;
    let sessions = 0;
    for (const w of workouts) {
      if (w.status !== 'done' || w.day < week || w.day > end) continue;
      sessions++;
      const bw = w.bodyweight ?? fallbackBw;
      for (const e of w.entries) {
        const ex = exMap.get(e.exerciseId);
        if (!ex) continue;
        for (const s of doneSets(e.sets)) {
          sets++;
          if (ex.kind !== 'pdc') tonnage += effLoad(ex.kind, s.load, bw) * s.reps;
        }
      }
    }
    return { week, tonnage: Math.round(tonnage), sets, sessions };
  });
}

/** Séries par groupe musculaire, en moyenne par semaine, entre `from` et `to`. */
export function setsPerMuscle(workouts: Workout[], exMap: Map<number, Exercise>, from: string, to: string): Record<Muscle, number> {
  const res: Record<Muscle, number> = { pecs: 0, dos: 0, epaules: 0, biceps: 0, triceps: 0, jambes: 0, abdos: 0 };
  for (const w of workouts) {
    if (w.status !== 'done' || w.day < from || w.day > to) continue;
    for (const e of w.entries) {
      const ex = exMap.get(e.exerciseId);
      if (ex) res[ex.muscle] += doneSets(e.sets).length;
    }
  }
  const weeks = Math.max(1, Math.round(((new Date(`${to}T12:00:00`).getTime() - new Date(`${from}T12:00:00`).getTime()) / 86_400_000 + 1) / 7));
  for (const k of Object.keys(res) as Muscle[]) res[k] = Math.round((res[k] / weeks) * 10) / 10;
  return res;
}

export interface SessionComparison {
  workout: Workout;
  previous: Workout;
  /** 1RM estimé (ou reps) avant/après, et volume de l'exercice avant/après */
  items: { ex: Exercise; before: number; after: number; pct: number; unit: 'kg' | 'reps'; volPct: number }[];
  volumeBefore: number;
  volumeAfter: number;
  volumePct: number;
}

function workoutVolume(w: Workout, exMap: Map<number, Exercise>, fallbackBw: number): number {
  let v = 0;
  for (const e of w.entries) {
    const ex = exMap.get(e.exerciseId);
    if (!ex || ex.kind === 'pdc') continue;
    for (const s of doneSets(e.sets)) v += effLoad(ex.kind, s.load, w.bodyweight ?? fallbackBw) * s.reps;
  }
  return Math.round(v);
}

/** Dernière séance comparée à la précédente du même type (ou ayant des exercices en commun). */
export function compareLastSession(workouts: Workout[], exMap: Map<number, Exercise>, fallbackBw: number): SessionComparison | null {
  const done = workouts.filter((w) => w.status === 'done').sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const workout = done[done.length - 1];
  if (!workout) return null;
  const earlier = done.slice(0, -1).reverse();
  const previous =
    (workout.templateId !== undefined && earlier.find((w) => w.templateId === workout.templateId)) ||
    earlier.find((w) => w.exerciseIds.some((id) => workout.exerciseIds.includes(id)));
  if (!previous) return null;
  const items: SessionComparison['items'] = [];
  for (const id of workout.exerciseIds) {
    const ex = exMap.get(id);
    if (!ex || !previous.exerciseIds.includes(id)) continue;
    const hist = historyFor(ex, [previous, workout], fallbackBw);
    if (hist.length < 2) continue;
    const before = Math.round(perf(ex, hist[0]) * 10) / 10;
    const after = Math.round(perf(ex, hist[1]) * 10) / 10;
    const volume = (s: ExSession) => (ex.kind === 'pdc' ? s.totalReps : s.volume);
    items.push({
      ex,
      before,
      after,
      pct: pctOf(before, after),
      unit: ex.kind === 'pdc' ? 'reps' : 'kg',
      volPct: pctOf(volume(hist[0]), volume(hist[1])),
    });
  }
  const volumeBefore = workoutVolume(previous, exMap, fallbackBw);
  const volumeAfter = workoutVolume(workout, exMap, fallbackBw);
  return { workout, previous, items, volumeBefore, volumeAfter, volumePct: pctOf(volumeBefore, volumeAfter) };
}

/** Repères de volume pour la prise de muscle (séries par muscle et par semaine). */
export const SETS_TARGET = { min: 10, max: 20 };
