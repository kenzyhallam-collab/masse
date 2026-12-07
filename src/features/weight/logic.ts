// Règles du suivi du poids et des ajustements de l'objectif calorique.
// - On travaille sur la MOYENNE de la semaine (lundi → dimanche), avec au moins 3 pesées.
// - La semaine de départ (celle du début de la prise de masse) sert de référence.
// - La 1re semaine est ignorée : eau, glycogène et créatine font monter la balance sans vraie prise.
// - Plus de 0,5 kg pris en une semaine → -150 kcal (trop vite = surtout du gras).
// - Moins de +0,2 kg en 2 semaines → +150 kcal ; poids en baisse sur 2 semaines → +200 kcal.
// - Après une hausse, on attend 2 semaines avant de juger à nouveau (le temps que ça agisse).

import type { Adjustment, Profile, Verdict, WeightEntry } from '../../db/types';
import { addDays, diffDays, weekStart } from '../../core/dates';
import { fmtNum } from '../../core/format';

export const TARGET_GAIN = { min: 0.25, max: 0.35 }; // kg par semaine (1 à 1,5 kg par mois)
export const MIN_WEIGHINS = 3;
export const TOO_FAST = 0.5; // kg en 1 semaine
export const SLOW_2W = 0.2; // kg en 2 semaines

export interface WeekStat {
  week: string;
  count: number;
  avg: number | null;
}

const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const r2 = (x: number) => Math.round(x * 100) / 100;

export function weekStats(entries: WeightEntry[], week: string): WeekStat {
  const end = addDays(week, 6);
  const list = entries.filter((e) => e.day >= week && e.day <= end);
  return { week, count: list.length, avg: list.length ? r2(mean(list.map((e) => e.kg))) : null };
}

/** Semaine de départ (celle qui contient le début) et semaines de la prise de masse. */
export function phaseWeeks(p: Pick<Profile, 'start' | 'end'>): { baseline: string; weeks: string[] } {
  const baseline = weekStart(p.start);
  const weeks: string[] = [];
  for (let w = addDays(baseline, 7); w <= p.end; w = addDays(w, 7)) weeks.push(w);
  return { baseline, weeks };
}

const kg = (x: number) => `${fmtNum(x, 2)} kg`;
const signed = (x: number) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${fmtNum(Math.abs(x), 2)} kg`;

export interface Decision {
  verdict: Verdict;
  delta: number;
  avg: number | null;
  count: number;
  change: number | null;
  text: string;
}

/**
 * Bilan d'une semaine terminée.
 * `history` : bilans déjà enregistrés (pour le délai après un ajustement).
 * `kcal` : objectif actuel, pour expliquer le nouvel objectif.
 */
export function decideWeek(week: string, entries: WeightEntry[], p: Pick<Profile, 'start' | 'end'>, history: Adjustment[], kcal: number): Decision {
  const { baseline, weeks } = phaseWeeks(p);
  const idx = weeks.indexOf(week);
  const cur = weekStats(entries, week);
  const base = { avg: cur.avg, count: cur.count };

  if (week === baseline) {
    return {
      ...base,
      verdict: 'depart',
      delta: 0,
      change: null,
      text:
        cur.avg !== null
          ? `Moyenne de départ : ${kg(cur.avg)} (${cur.count} pesée${cur.count > 1 ? 's' : ''}). C’est ta référence pour la suite.`
          : 'Pas de pesée la semaine de départ : ta première moyenne complète servira de référence.',
    };
  }
  if (cur.count < MIN_WEIGHINS) {
    return {
      ...base,
      verdict: 'pas-assez',
      delta: 0,
      change: null,
      text: `Seulement ${cur.count} pesée${cur.count > 1 ? 's' : ''} cette semaine : pas assez pour juger, je ne change rien. Vise 3 à 4 pesées le matin.`,
    };
  }

  const prev = weekStats(entries, addDays(week, -7));
  const weekly = prev.count >= MIN_WEIGHINS || (prev.count >= 2 && idx === 0) ? r2(cur.avg! - prev.avg!) : null;

  if (idx === 0) {
    return {
      ...base,
      verdict: 'premiere-semaine',
      delta: 0,
      change: weekly,
      text:
        weekly !== null
          ? `${signed(weekly)} par rapport à la semaine de départ. Normal la 1re semaine : plus de glucides, de sel et la créatine font garder de l’eau. Je ne change rien, on juge à partir de la semaine prochaine.`
          : '1re semaine : on prend tes repères (les variations d’eau sont normales au début). Je ne change rien.',
    };
  }

  const active = history.filter((h) => !h.undone && h.delta !== 0).sort((a, b) => a.week.localeCompare(b.week));
  const last = active[active.length - 1];

  // Trop rapide
  if (weekly !== null && weekly > TOO_FAST && !(last && last.delta < 0 && diffDays(last.week, week) <= 7)) {
    return {
      ...base,
      verdict: 'trop-rapide',
      delta: -150,
      change: weekly,
      text: `Tu as pris ${signed(weekly)} en une semaine (moyenne ${kg(prev.avg!)} → ${kg(cur.avg!)}). Au-delà de +0,5 kg par semaine, c’est surtout du gras qui s’ajoute. J’enlève 150 kcal par jour : ton objectif passe de ${fmtNum(kcal, 0)} à ${fmtNum(kcal - 150, 0)} kcal. Concrètement : environ 40 g de riz (cru) en moins au dîner, ou saute la collation.`,
    };
  }

  // Trop lent : on regarde 2 semaines
  if (idx >= 2) {
    const ref = weekStats(entries, addDays(week, -14));
    const waited = !last || last.delta < 0 || diffDays(last.week, week) >= 14;
    if (ref.count >= MIN_WEIGHINS && waited) {
      const change = r2(cur.avg! - ref.avg!);
      if (change <= 0) {
        return {
          ...base,
          verdict: 'perte',
          delta: 200,
          change,
          text: `En 2 semaines, ta moyenne est passée de ${kg(ref.avg!)} à ${kg(cur.avg!)} (${signed(change)}) : tu ne prends pas de poids. J’ajoute 200 kcal par jour : ton objectif passe de ${fmtNum(kcal, 0)} à ${fmtNum(kcal + 200, 0)} kcal. Concrètement : environ 55 g de riz (cru) en plus au dîner, ou 2 tartines de beurre de cacahuète.`,
        };
      }
      if (change < SLOW_2W) {
        return {
          ...base,
          verdict: 'trop-lent',
          delta: 150,
          change,
          text: `En 2 semaines, ta moyenne est passée de ${kg(ref.avg!)} à ${kg(cur.avg!)} (${signed(change)}) : c’est trop lent (objectif : +0,5 à +0,7 kg en 2 semaines). J’ajoute 150 kcal par jour : ton objectif passe de ${fmtNum(kcal, 0)} à ${fmtNum(kcal + 150, 0)} kcal. Concrètement : environ 40 g de riz (cru) en plus au dîner, ou une banane et une cuillère de beurre de cacahuète.`,
        };
      }
    }
  }

  if (weekly === null) {
    return {
      ...base,
      verdict: 'objectif',
      delta: 0,
      change: null,
      text: `Moyenne de la semaine : ${kg(cur.avg!)}. Pas assez de pesées la semaine d’avant pour comparer : je ne change rien.`,
    };
  }
  if (weekly < 0.1) {
    return {
      ...base,
      verdict: 'a-surveiller',
      delta: 0,
      change: weekly,
      text: `${signed(weekly)} cette semaine (moyenne ${kg(cur.avg!)}) : un peu lent. On attend une 2e semaine avant d’ajouter des calories : mange bien tout ton plan, gainer compris.`,
    };
  }
  const comment =
    weekly < TARGET_GAIN.min
      ? 'un peu en dessous de l’idéal, mais ça progresse'
      : weekly > TARGET_GAIN.max
        ? 'un peu au-dessus de l’idéal, mais ça reste bien'
        : 'pile dans l’objectif';
  return {
    ...base,
    verdict: 'objectif',
    delta: 0,
    change: weekly,
    text: `${signed(weekly)} cette semaine (moyenne ${kg(cur.avg!)}) : ${comment} (+0,25 à +0,35 kg/semaine). On ne change rien 💪`,
  };
}

export const VERDICT_LABEL: Record<Verdict, { icon: string; label: string }> = {
  depart: { icon: '📍', label: 'Départ' },
  'premiere-semaine': { icon: '💧', label: '1re semaine' },
  'pas-assez': { icon: '❓', label: 'Pas assez de pesées' },
  objectif: { icon: '✅', label: 'Dans l’objectif' },
  'a-surveiller': { icon: '👀', label: 'À surveiller' },
  'trop-lent': { icon: '🐢', label: 'Trop lent : +150 kcal' },
  perte: { icon: '📉', label: 'En baisse : +200 kcal' },
  'trop-rapide': { icon: '🚀', label: 'Trop rapide : −150 kcal' },
};

/** Couloir visé : depuis la moyenne de départ, +0,25 à +0,35 kg par semaine. */
export function corridor(startAvg: number, startDay: string, day: string): { lo: number; hi: number } {
  const weeks = Math.max(0, diffDays(startDay, day) / 7);
  return { lo: startAvg + TARGET_GAIN.min * weeks, hi: startAvg + TARGET_GAIN.max * weeks };
}

/** La pesée est-elle à demander aujourd'hui ? */
export function weighInState(p: Pick<Profile, 'weighDays'>, today: string, hour: number, entries: WeightEntry[]): 'fait' | 'demander' | 'rien' {
  if (entries.some((e) => e.day === today)) return 'fait';
  const wd = new Date(`${today}T12:00:00`).getDay();
  return p.weighDays.includes(wd) && hour < 13 ? 'demander' : 'rien';
}

/** Jour de pesée suivant (pour « prochaine pesée : mercredi »). */
export function nextWeighDay(p: Pick<Profile, 'weighDays'>, today: string): string | null {
  for (let i = 1; i <= 7; i++) {
    const d = addDays(today, i);
    if (p.weighDays.includes(new Date(`${d}T12:00:00`).getDay())) return d;
  }
  return null;
}
