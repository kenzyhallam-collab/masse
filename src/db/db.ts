import Dexie, { type Table } from 'dexie';
import type { Adjustment, Exercise, FoodEntry, Meta, Photo, Plan, Profile, Template, WeightEntry, Workout } from './types';

/**
 * Base de données locale (IndexedDB) via Dexie.
 * Toute lecture/écriture passe par ce module : le jour où l'appli aura des comptes
 * et une synchronisation en ligne, c'est ici qu'on branchera le serveur.
 */
export class MasseDB extends Dexie {
  declare profile: Table<Profile, string>;
  declare exercises: Table<Exercise, number>;
  declare templates: Table<Template, number>;
  declare workouts: Table<Workout, number>;
  declare photos: Table<Photo, number>;
  declare weights: Table<WeightEntry, number>;
  declare meta: Table<Meta, string>;
  declare foodLog: Table<FoodEntry, number>;
  declare plans: Table<Plan, number>;
  declare adjustments: Table<Adjustment, number>;

  constructor() {
    super('masse');
    this.version(1).stores({
      profile: 'id',
      exercises: '++id, &slug, muscle',
      templates: '++id, &slug, order',
      workouts: '++id, day, startedAt, status, templateId, *exerciseIds',
      photos: '++id, kind, refId',
      weights: '++id, &day',
      meta: 'key',
    });
    // Étape 2 : nutrition (journal des repas + plannings du batch)
    this.version(2).stores({
      foodLog: '++id, day, planKey',
      plans: '++id, &batchDay',
    });
    // Étape 3 : bilans hebdomadaires du poids et ajustements de l'objectif
    this.version(3).stores({
      adjustments: '++id, &week',
    });
  }
}

export const db = new MasseDB();

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}
