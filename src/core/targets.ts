import type { Job, Profile } from '../db/types';

/** Facteur d'activité : base selon le métier + 0,04 par séance de muscu hebdomadaire. */
export const JOB_BASE: Record<Job, number> = { assis: 1.25, debout: 1.4, physique: 1.55 };
export const JOB_LABEL: Record<Job, string> = {
  assis: 'métier assis',
  debout: 'métier debout',
  physique: 'métier très physique',
};

export function activityFactor(job: Job, sessions: number): number {
  return Math.min(1.9, Math.round((JOB_BASE[job] + 0.04 * sessions) * 1000) / 1000);
}

/** Métabolisme de base, formule de Mifflin-St Jeor. */
export function bmrMifflin(p: Pick<Profile, 'sex' | 'weightKg' | 'heightCm' | 'age'>): number {
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'h' ? 5 : -161);
}

export interface Targets {
  bmr: number;
  factor: number;
  maintenance: number;
  kcal: number;
  protMin: number;
  protMax: number;
  weightUsed: number;
}

export function computeTargets(p: Profile, weightKg: number = p.weightKg): Targets {
  const bmr = bmrMifflin({ ...p, weightKg });
  const factor = activityFactor(p.job, p.sessionsPerWeek);
  const maintenance = Math.round(bmr * factor);
  const kcal = Math.round((maintenance + p.surplusKcal + p.kcalAdjust) / 10) * 10;
  return {
    bmr: Math.round(bmr),
    factor,
    maintenance,
    kcal,
    protMin: Math.round(1.7 * weightKg),
    protMax: Math.round(2.0 * weightKg),
    weightUsed: weightKg,
  };
}

/** Muscle Gainer Whey & Oats vanille (Decathlon), pour 100 g. */
export const GAINER_PER_100G = { kcal: 372, prot: 33, carbs: 50, sugars: 15, fat: 3.6 };
/** Lait demi-écrémé, pour 100 ml (table Ciqual). */
export const MILK_SEMI_PER_100ML = { kcal: 46, prot: 3.3, carbs: 4.8, fat: 1.6 };

export function gainerServing(p: Pick<Profile, 'gainerDoseG' | 'gainerMilkMl'>) {
  const g = p.gainerDoseG / 100;
  const m = p.gainerMilkMl / 100;
  return {
    kcal: Math.round(GAINER_PER_100G.kcal * g + MILK_SEMI_PER_100ML.kcal * m),
    prot: Math.round(GAINER_PER_100G.prot * g + MILK_SEMI_PER_100ML.prot * m),
  };
}
