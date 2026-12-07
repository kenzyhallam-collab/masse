import { describe, expect, it } from 'vitest';
import type { Exercise, Workout } from '../../db/types';
import { compareLastSession, exerciseProgress, setsPerMuscle, strengthSummary, weeklyVolume } from './analysis';

const ex = (id: number, muscle: Exercise['muscle'], kind: Exercise['kind'] = 'charge'): Exercise => ({
  id,
  slug: `ex-${id}`,
  name: `Exo ${id}`,
  muscle,
  kind,
  equipment: 'barre',
  targetReps: 8,
  increment: 2.5,
  custom: false,
  createdAt: '',
});
const bench = ex(1, 'pecs');
const curl = ex(2, 'biceps');
const exMap = new Map([bench, curl].map((e) => [e.id!, e]));

let n = 0;
function w(day: string, templateId: number, entries: [number, [number, number][]][]): Workout {
  n++;
  return {
    id: n,
    day,
    startedAt: `${day}T18:00:00.000Z`,
    status: 'done',
    title: 'Pecs – Biceps',
    templateId,
    entries: entries.map(([exerciseId, sets], i) => ({ uid: `${n}-${i}`, exerciseId, sets: sets.map(([load, reps]) => ({ load, reps, done: true })) })),
    exerciseIds: entries.map(([id]) => id),
    bodyweight: 66,
  };
}

const workouts = [
  w('2026-12-14', 1, [[1, [[60, 8], [60, 8], [60, 8]]], [2, [[30, 10], [30, 10]]]]),
  w('2026-12-17', 1, [[1, [[62.5, 8], [62.5, 8], [62.5, 7]]], [2, [[30, 10], [30, 10]]]]),
  w('2026-12-21', 1, [[1, [[62.5, 8], [62.5, 8], [62.5, 8]]], [2, [[32.5, 9], [32.5, 8]]]]),
];

describe('progression par exercice', () => {
  it('calcule l’évolution du 1RM estimé en %', () => {
    const list = exerciseProgress([bench, curl], workouts, 66);
    const b = list.find((x) => x.ex.id === 1)!;
    expect(b.first).toBeCloseTo(76, 1); // 60 × (1 + 8/30)
    expect(b.last).toBeCloseTo(79.2, 1); // 62,5 × (1 + 8/30)
    expect(b.pct).toBeCloseTo(4.2, 1);
    expect(b.records).toBe(1);
    const s = strengthSummary(list);
    expect(s.up).toBe(2);
  });

  it('compare la dernière séance à la précédente du même type', () => {
    const c = compareLastSession(workouts, exMap, 66)!;
    expect(c.previous.day).toBe('2026-12-17');
    const b = c.items.find((i) => i.ex.id === 1)!;
    expect(b.pct).toBeCloseTo(0, 5); // même meilleure série…
    expect(b.volPct).toBeGreaterThan(0); // … mais une rep de plus
    expect(c.items.find((i) => i.ex.id === 2)!.pct).toBeGreaterThan(0);
    expect(c.volumeAfter).toBeGreaterThan(c.volumeBefore);
  });

  it('volume par semaine et séries par muscle', () => {
    const v = weeklyVolume(workouts, exMap, 66, '2026-12-23', 2);
    expect(v.map((x) => x.sessions)).toEqual([2, 1]);
    expect(v[1].sets).toBe(5);
    const m = setsPerMuscle(workouts, exMap, '2026-12-14', '2026-12-27');
    expect(m.pecs).toBe(4.5); // 9 séries sur 2 semaines
    expect(m.biceps).toBe(3);
  });
});
