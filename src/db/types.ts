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
  /** jours de pesée (0 = dimanche … 6 = samedi) */
  weighDays: number[];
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

// ---------- Nutrition ----------

export type MealSlot = 'dejeuner' | 'diner';

/** Un plat du batch : recette, nombre de boîtes et taille de portion. */
export interface PlanDish {
  recipeId: string;
  role: MealSlot;
  portions: number;
  /** taille de portion par rapport à la portion standard (1,6 = 60 % de plus) */
  factor: number;
  /** féculent ajouté par boîte (riz, pâtes, semoule crus) pour les grosses portions */
  extra?: { id: string; grams: number };
  /** valeurs d'UNE portion (boîte) */
  kcal: number;
  prot: number;
}

export interface PlanMeal {
  day: string;
  slot: MealSlot;
  recipeId: string;
  storage: 'frigo' | 'congelateur';
}

export interface PlanExtra {
  day: string;
  recipeId: string;
  kind: 'dessert' | 'collation';
}

export interface Plan {
  id?: number;
  /** jour du batch (dimanche) */
  batchDay: string;
  days: number;
  dishesCount: number;
  seed: number;
  createdAt: string;
  dishes: PlanDish[];
  meals: PlanMeal[];
  extras: PlanExtra[];
  targets: { kcal: number; lunch: number; dinner: number; gainer: number; gap: number };
  /** cases cochées de la liste de courses */
  checked: string[];
  custom: { id: string; label: string }[];
  /** étapes du batch faites */
  sessionDone: string[];
}

// ---------- Poids ----------

export type Verdict =
  | 'depart'
  | 'premiere-semaine'
  | 'pas-assez'
  | 'objectif'
  | 'a-surveiller'
  | 'trop-lent'
  | 'perte'
  | 'trop-rapide';

/** Bilan d'une semaine de pesées, et ajustement éventuel de l'objectif calorique. */
export interface Adjustment {
  id?: number;
  /** lundi de la semaine évaluée */
  week: string;
  at: string;
  verdict: Verdict;
  /** changement de l'objectif (kcal/jour) : +150, +200, -150 ou 0 */
  delta: number;
  avg: number | null;
  count: number;
  /** variation retenue (kg) : sur 1 semaine (trop rapide) ou 2 semaines (trop lent) */
  change: number | null;
  kcalBefore: number;
  kcalAfter: number;
  text: string;
  undone?: boolean;
}

export interface FoodEntry {
  id?: number;
  day: string;
  at: string;
  label: string;
  kcal: number;
  prot: number;
  kind: 'batch' | 'gainer' | 'dessert' | 'collation' | 'recette' | 'autre';
  recipeId?: string;
  /** lien avec le planning : « 2026-12-14|dejeuner », « 2026-12-14|gainer »… */
  planKey?: string;
}
