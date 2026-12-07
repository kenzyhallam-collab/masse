import { db } from './db';
import type { Profile } from './types';
import { useLive } from '../core/useLive';

/** Profil prérempli (modifiable dans l'onboarding et les réglages). */
export const DEFAULT_PROFILE: Profile = {
  id: 'me',
  sex: 'h',
  age: 20,
  heightCm: 175,
  weightKg: 65.5,
  sessionsPerWeek: 4,
  job: 'debout',
  surplusKcal: 300,
  kcalAdjust: 0,
  dislikes: [],
  allergies: [],
  noBreakfast: true,
  morningMilkIssue: true,
  lightLunch: true,
  gainerMoment: 'gouter',
  gainerDoseG: 100,
  gainerMilkMl: 300,
  creatineG: 5,
  budgetWeek: 40,
  kitchen: { four: true, microondes: true, mixeur: true, plaques: true, airfryer: false },
  tupperware: 10,
  freezer: 'moyen',
  start: '2026-12-13',
  end: '2027-01-31',
  weighDays: [1, 3, 5, 0],
  onboarded: false,
};

export async function getProfile(): Promise<Profile> {
  const stored = await db.profile.get('me');
  return {
    ...DEFAULT_PROFILE,
    ...stored,
    kitchen: { ...DEFAULT_PROFILE.kitchen, ...stored?.kitchen },
    id: 'me',
  };
}

export async function saveProfile(patch: Partial<Profile>): Promise<void> {
  await db.transaction('rw', db.profile, async () => {
    const current = await getProfile();
    await db.profile.put({ ...current, ...patch, id: 'me' });
  });
}

export function useProfile(): Profile | undefined {
  return useLive(getProfile, []);
}
