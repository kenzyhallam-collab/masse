import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE } from '../db/profile';
import { computeTargets, gainerServing } from './targets';

describe('objectif calorique', () => {
  it('profil par défaut : ~2 880 kcal et 111-131 g de protéines', () => {
    const t = computeTargets(DEFAULT_PROFILE);
    expect(t.bmr).toBe(1654);
    expect(t.factor).toBeCloseTo(1.56, 3);
    expect(t.maintenance).toBe(2580);
    expect(t.kcal).toBe(2880);
    expect(t.protMin).toBe(111);
    expect(t.protMax).toBe(131);
  });
  it('se recalcule avec le poids et les séances', () => {
    const t = computeTargets({ ...DEFAULT_PROFILE, sessionsPerWeek: 3 }, 67);
    expect(t.kcal).toBeGreaterThan(2800);
    expect(t.kcal).toBeLessThan(2900);
    expect(computeTargets({ ...DEFAULT_PROFILE, kcalAdjust: 150 }).kcal).toBe(3030);
  });
  it('gainer + lait', () => {
    expect(gainerServing(DEFAULT_PROFILE)).toEqual({ kcal: 510, prot: 43 });
  });
});
