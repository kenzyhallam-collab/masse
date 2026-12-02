// Modèle de données de l'appli. Tout est stocké sur le téléphone (IndexedDB).

export type Sex = 'h' | 'f';
export type Job = 'assis' | 'debout' | 'physique';
export type Muscle = 'pecs' | 'dos' | 'epaules' | 'biceps' | 'triceps' | 'jambes' | 'abdos';
/** charge = kg soulevés ; lest = poids du corps + lest (dips, tractions) ; pdc = poids du corps, on compte les reps */
export type ExerciseKind = 'charge' | 'lest' | 'pdc';
export type Equipment = 'machine' | 'halteres' | 'barre' | 'poulie' | 'corps' | 'autre';
export type FreezerSize = 'petit' | 'moyen' | 'grand';

export interface Kitchen {
  four: boolean;
  microondes: boolean;
  mixeur: boolean;
  plaques: boolean;
  airfryer: boolean;
}

export interface Profile {
  id: 'me';
  sex: Sex;
  age: number;
  heightCm: number;
  /** poids du matin à jeun, en kg */
  weightKg: number;
  sessionsPerWeek: number;
  job: Job;
  /** surplus de la prise de masse (kcal) */
  surplusKcal: number;
  /** ajustements décidés par le suivi du poids (kcal, cumulés) */
  kcalAdjust: number;
  // Alimentation
  dislikes: string[];
  allergies: string[];
  noBreakfast: boolean;
  morningMilkIssue: boolean;
  lightLunch: boolean;
  gainerMoment: 'gouter' | 'soir';
  gainerDoseG: number;
  gainerMilkMl: number;
  creatineG: number;
  budgetWeek: number;
  // Cuisine
  kitchen: Kitchen;
  tupperware: number;
  freezer: FreezerSize;
  // Période de prise de masse
  start: string;
  end: string;
  onboarded: boolean;
}

export interface Exercise {
  id?: number;
  /** identifiant stable (exercices fournis) ou « perso-… » (créés par l'utilisateur) */
  slug: string;
  name: string;
  muscle: Muscle;
  kind: ExerciseKind;
  equipment: Equipment;
  /** reps visées par série : sert aux conseils de progression */
  targetReps: number;
  /** palier d'augmentation de charge (kg) */
  increment: number;
  notes?: string;
  /** petite vignette (data URL) pour reconnaître la machine dans les listes */
  thumb?: string;
  /** photo complète dans la table photos */
  photoId?: number;
  custom: boolean;
  archived?: boolean;
  createdAt: string;
}

export interface Template {
  id?: number;
  slug: string;
  name: string;
  order: number;
  exerciseIds: number[];
}

export interface SetRow {
  load: number | null;
  reps: number | null;
  done: boolean;
}

export interface WorkoutEntry {
  uid: string;
  exerciseId: number;
  sets: SetRow[];
}

export interface Workout {
  id?: number;
  /** jour local AAAA-MM-JJ */
  day: string;
  startedAt: string;
  endedAt?: string;
  status: 'active' | 'done';
  title: string;
  templateId?: number;
  entries: WorkoutEntry[];
  /** index pour retrouver l'historique d'un exercice */
  exerciseIds: number[];
  /** poids du corps au moment de la séance (pour dips/tractions lestés) */
  bodyweight?: number;
  lastSetAt?: string;
  notes?: string;
}

export interface Photo {
  id?: number;
  kind: 'exercise' | 'frigo';
  refId?: number;
  dataUrl: string;
  createdAt: string;
}

export interface WeightEntry {
  id?: number;
  day: string;
  kg: number;
  createdAt: string;
}

export interface Meta {
  key: string;
  value: unknown;
}
