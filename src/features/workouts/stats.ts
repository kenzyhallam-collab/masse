import type { Exercise, ExerciseKind, SetRow, Workout } from '../../db/types';
import { fmtNum, roundTo } from '../../core/format';

/** 1RM estimé, formule d'Epley : charge × (1 + reps / 30). */
export function e1rm(load: number, reps: number): number {
  if (reps <= 0 || load <= 0) return 0;
  return reps === 1 ? load : load * (1 + reps / 30);
}

export interface DoneSet {
  load: number;
  reps: number;
}

/** Résumé d'un exercice sur une séance. */
export interface ExSession {
  workoutId: number;
  day: string;
  startedAt: string;
  sets: DoneSet[];
  /** charge (ou lest) la plus lourde de la séance */
  topLoad: number;
  /** meilleur 1RM estimé (poids du corps inclus pour les exercices lestés) */
  bestE1rm: number;
  volume: number;
  totalReps: number;
  maxReps: number;
  bw: number;
}

type ExLike = Pick<Exercise, 'id' | 'kind' | 'targetReps' | 'increment'>;

/** Charge réellement déplacée : lest + poids du corps pour dips/tractions. */
export function effLoad(kind: ExerciseKind, load: number, bw: number): number {
  if (kind === 'lest') return bw + load;
  if (kind === 'pdc') return bw;
  return load;
}

export function doneSets(sets: SetRow[]): DoneSet[] {
  return sets.filter((s) => s.done && (s.reps ?? 0) > 0).map((s) => ({ load: s.load ?? 0, reps: s.reps! }));
}

export function summarize(w: Workout, ex: ExLike, fallbackBw: number): ExSession | null {
  const sets = w.entries.filter((e) => e.exerciseId === ex.id).flatMap((e) => doneSets(e.sets));
  if (!sets.length) return null;
  const bw = w.bodyweight ?? fallbackBw;
  let topLoad = 0;
  let best = 0;
  let volume = 0;
  let totalReps = 0;
  let maxReps = 0;
  for (const s of sets) {
    topLoad = Math.max(topLoad, s.load);
    const L = effLoad(ex.kind, s.load, bw);
    best = Math.max(best, e1rm(L, s.reps));
    volume += L * s.reps;
    totalReps += s.reps;
    maxReps = Math.max(maxReps, s.reps);
  }
  return {
    workoutId: w.id!,
    day: w.day,
    startedAt: w.startedAt,
    sets,
    topLoad,
    bestE1rm: best,
    volume,
    totalReps,
    maxReps,
    bw,
  };
}

/** Historique d'un exercice (séances terminées, de la plus ancienne à la plus récente). */
export function historyFor(ex: ExLike, workouts: Workout[], fallbackBw: number, before?: string): ExSession[] {
  return workouts
    .filter((w) => w.status === 'done' && (!before || w.startedAt < before))
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .map((w) => summarize(w, ex, fallbackBw))
    .filter((s): s is ExSession => s !== null);
}

/** Mesure de performance d'une séance : 1RM estimé, ou total de reps pour le poids du corps. */
export function perf(ex: ExLike, s: ExSession): number {
  return ex.kind === 'pdc' ? s.totalReps : s.bestE1rm;
}

/** Aucun progrès sur les 3 dernières séances. */
export function isStagnating(ex: ExLike, hist: ExSession[]): boolean {
  if (hist.length < 3) return false;
  const last3 = hist.slice(-3).map((s) => perf(ex, s));
  if (hist.length === 3) return last3[1] <= last3[0] + 1e-9 && last3[2] <= last3[0] + 1e-9;
  const before = Math.max(...hist.slice(0, -3).map((s) => perf(ex, s)));
  return Math.max(...last3) <= before + 1e-9;
}

function topSets(s: ExSession): DoneSet[] {
  return s.sets.filter((x) => x.load === s.topLoad);
}

function allRepsDone(ex: ExLike, s: ExSession): boolean {
  const top = topSets(s);
  return top.length > 0 && top.every((x) => x.reps >= ex.targetReps);
}

/** Charge suivante disponible : le prochain multiple du palier (22,5 kg en haltères de 2 en 2 → 24 kg). */
export function nextLoad(ex: ExLike, s: ExSession): number {
  if (!allRepsDone(ex, s)) return s.topLoad;
  const inc = ex.increment > 0 ? ex.increment : 2.5;
  return roundTo(Math.floor(s.topLoad / inc + 1e-9) * inc + inc, 0.25);
}

/** « 60 kg », « +10 kg de lest », « sans lest » */
export function fmtLoad(kind: ExerciseKind, load: number): string {
  if (kind === 'lest') return load > 0 ? `+${fmtNum(load, 2)} kg de lest` : 'sans lest';
  return `${fmtNum(load, 2)} kg`;
}

/** « 4×8 à 60 kg », « 8, 8, 7 à 60 kg · 2×10 à 40 kg », « 4×6 à +10 kg », « 3×15 reps » */
export function formatSets(kind: ExerciseKind, sets: DoneSet[]): string {
  if (!sets.length) return '—';
  const same = (a: number[]) => a.every((x) => x === a[0]);
  if (kind === 'pdc') {
    const reps = sets.map((s) => s.reps);
    return same(reps) ? `${reps.length}×${reps[0]} reps` : `${reps.join(', ')} reps`;
  }
  const groups: { load: number; reps: number[] }[] = [];
  for (const s of sets) {
    const g = groups[groups.length - 1];
    if (g && g.load === s.load) g.reps.push(s.reps);
    else groups.push({ load: s.load, reps: [s.reps] });
  }
  return groups
    .map((g) => {
      const at =
        kind === 'lest' ? (g.load > 0 ? `à +${fmtNum(g.load, 2)} kg` : 'sans lest') : `à ${fmtNum(g.load, 2)} kg`;
      return `${same(g.reps) ? `${g.reps.length}×${g.reps[0]}` : g.reps.join(', ')} ${at}`;
    })
    .join(' · ');
}

export interface Advice {
  tone: 'up' | 'keep' | 'warn' | 'info';
  text: string;
}

/** Conseils de progression par règles simples (double progression). */
export function adviceFor(ex: ExLike, hist: ExSession[]): Advice[] {
  const out: Advice[] = [];
  const target = ex.targetReps;
  const last = hist[hist.length - 1];
  if (!last) {
    out.push({
      tone: 'info',
      text:
        ex.kind === 'pdc'
          ? 'Première fois : fais le maximum de reps propres, en gardant 1 ou 2 reps en réserve.'
          : `Première fois : choisis une charge qui te permet ~${target} reps propres (1 ou 2 reps en réserve).`,
    });
    return out;
  }
  const top = topSets(last);
  if (ex.kind === 'pdc') {
    out.push({ tone: 'up', text: `Vise +1 rep par série (dernière fois : ${last.sets.map((s) => s.reps).join(', ')}).` });
  } else if (allRepsDone(ex, last)) {
    out.push({
      tone: 'up',
      text: `Toutes tes reps faites (${formatSets(ex.kind, top)}) → passe à ${fmtLoad(ex.kind, nextLoad(ex, last))}.`,
    });
  } else {
    out.push({
      tone: 'keep',
      text: `Garde ${fmtLoad(ex.kind, last.topLoad)} et vise ${target} reps à chaque série (dernière fois : ${top
        .map((s) => s.reps)
        .join(', ')}).`,
    });
  }
  if (isStagnating(ex, hist)) {
    const deload =
      ex.kind === 'charge'
        ? `baisse à ${fmtLoad(ex.kind, roundTo(last.topLoad * 0.9, ex.increment || 0.5))} puis remonte`
        : ex.kind === 'lest'
          ? `retire 5 kg de lest puis remonte`
          : `change d’angle ou ajoute un peu de lest`;
    out.push({
      tone: 'warn',
      text: `Stagnation depuis 3 séances. Essaie : ${deload}, ou change de fourchette (ex : 3×10-12). Vérifie aussi ton sommeil et tes calories.`,
    });
  }
  return out;
}

/** Séries proposées pour la prochaine fois : même structure que la dernière séance, charge ajustée. */
export function suggestSets(ex: ExLike, hist: ExSession[]): SetRow[] {
  const last = hist[hist.length - 1];
  if (!last) {
    return Array.from({ length: 3 }, () => ({
      load: ex.kind === 'charge' ? null : 0,
      reps: ex.kind === 'pdc' ? null : ex.targetReps,
      done: false,
    }));
  }
  const next = ex.kind === 'pdc' ? 0 : nextLoad(ex, last);
  return last.sets.map((s) => {
    if (ex.kind === 'pdc') return { load: 0, reps: s.reps + 1, done: false };
    if (s.load === last.topLoad) return { load: next, reps: ex.targetReps, done: false };
    return { load: s.load, reps: s.reps, done: false };
  });
}

/** Repère les séries qui battent un record (1RM estimé, charge max, ou reps max au poids du corps). */
export function recordFlags(ex: ExLike, sets: SetRow[], hist: ExSession[], bw: number): boolean[] {
  if (!hist.length) return sets.map(() => false);
  let bestPerf = Math.max(...hist.map((h) => (ex.kind === 'pdc' ? h.maxReps : h.bestE1rm)));
  let bestLoad = Math.max(...hist.map((h) => h.topLoad));
  return sets.map((s) => {
    if (!s.done || !s.reps) return false;
    const load = s.load ?? 0;
    const v = ex.kind === 'pdc' ? s.reps : e1rm(effLoad(ex.kind, load, bw), s.reps);
    let rec = false;
    if (v > bestPerf + 1e-9) {
      bestPerf = v;
      rec = true;
    }
    if (ex.kind !== 'pdc' && load > bestLoad + 1e-9) {
      bestLoad = load;
      rec = true;
    }
    return rec;
  });
}

export function recordMessage(ex: ExLike, sets: SetRow[], flags: boolean[], hist: ExSession[], bw: number): string {
  const i = flags.lastIndexOf(true);
  const s = sets[i];
  if (!s) return '🏆 Nouveau record !';
  if (ex.kind === 'pdc') return `🏆 Record : ${s.reps} reps d’affilée !`;
  const prev = Math.max(...hist.map((h) => h.bestE1rm));
  const now = e1rm(effLoad(ex.kind, s.load ?? 0, bw), s.reps ?? 0);
  if (now > prev + 1e-9) return `🏆 Record ! 1RM estimé ${fmtNum(now, 1)} kg (avant ${fmtNum(prev, 1)} kg)`;
  return `🏆 Record de charge : ${fmtLoad(ex.kind, s.load ?? 0)} !`;
}
