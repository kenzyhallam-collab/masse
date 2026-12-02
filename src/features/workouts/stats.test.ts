import { describe, expect, it } from 'vitest';
import type { Workout } from '../../db/types';
import { adviceFor, e1rm, formatSets, historyFor, isStagnating, recordFlags, suggestSets } from './stats';

const bench = { id: 1, kind: 'charge' as const, targetReps: 8, increment: 2.5 };
const dips = { id: 2, kind: 'lest' as const, targetReps: 8, increment: 2.5 };

let n = 0;
function w(day: string, exerciseId: number, sets: [number, number][], bodyweight = 66): Workout {
  n++;
  return {
    id: n,
    day,
    startedAt: `${day}T18:00:00.000Z`,
    status: 'done',
    title: 'test',
    entries: [{ uid: `u${n}`, exerciseId, sets: sets.map(([load, reps]) => ({ load, reps, done: true })) }],
    exerciseIds: [exerciseId],
    bodyweight,
  };
}

describe('1RM Epley', () => {
  it('calcule', () => {
    expect(e1rm(60, 8)).toBeCloseTo(76, 5);
    expect(e1rm(100, 1)).toBe(100);
    expect(e1rm(0, 10)).toBe(0);
  });
});

describe('conseils de progression', () => {
  it('propose d’augmenter quand toutes les reps sont faites', () => {
    const hist = historyFor(bench, [w('2026-12-14', 1, [[60, 8], [60, 8], [60, 8], [60, 8]])], 66);
    expect(adviceFor(bench, hist)[0].tone).toBe('up');
    expect(adviceFor(bench, hist)[0].text).toContain('62,5 kg');
    expect(suggestSets(bench, hist)).toEqual(Array.from({ length: 4 }, () => ({ load: 62.5, reps: 8, done: false })));
  });

  it('garde la charge si une série est ratée, et garde les séries d’échauffement', () => {
    const hist = historyFor(bench, [w('2026-12-14', 1, [[40, 10], [60, 8], [60, 8], [60, 6]])], 66);
    expect(adviceFor(bench, hist)[0].tone).toBe('keep');
    expect(suggestSets(bench, hist)).toEqual([
      { load: 40, reps: 10, done: false },
      { load: 60, reps: 8, done: false },
      { load: 60, reps: 8, done: false },
      { load: 60, reps: 8, done: false },
    ]);
  });

  it('détecte une stagnation sur 3 séances', () => {
    const ws = [
      w('2026-12-01', 1, [[60, 8]]),
      w('2026-12-04', 1, [[60, 8]]),
      w('2026-12-08', 1, [[60, 7]]),
      w('2026-12-11', 1, [[60, 8]]),
    ];
    const hist = historyFor(bench, ws, 66);
    expect(isStagnating(bench, hist)).toBe(true);
    expect(adviceFor(bench, hist).some((a) => a.tone === 'warn')).toBe(true);
    // une progression sur la dernière séance → plus de stagnation
    const hist2 = historyFor(bench, [...ws.slice(0, 3), w('2026-12-11', 1, [[62.5, 8]])], 66);
    expect(isStagnating(bench, hist2)).toBe(false);
  });

  it('haltères : vise la charge suivante qui existe', () => {
    const db = { id: 3, kind: 'charge' as const, targetReps: 8, increment: 2 };
    const hist = historyFor(db, [w('2026-12-14', 3, [[22.5, 8], [22.5, 8]])], 66);
    expect(suggestSets(db, hist)[0].load).toBe(24);
    const hist2 = historyFor(db, [w('2026-12-15', 3, [[24, 8], [24, 9]])], 66);
    expect(suggestSets(db, hist2)[0].load).toBe(26);
  });

  it('lest : propose d’ajouter du lest', () => {
    const hist = historyFor(dips, [w('2026-12-14', 2, [[0, 8], [0, 8], [0, 9]])], 66);
    expect(adviceFor(dips, hist)[0].text).toContain('+2,5 kg de lest');
  });
});

describe('records', () => {
  it('repère un nouveau record de 1RM estimé', () => {
    const hist = historyFor(bench, [w('2026-12-14', 1, [[60, 8]])], 66);
    const flags = recordFlags(bench, [
      { load: 60, reps: 8, done: true },
      { load: 62.5, reps: 8, done: true },
      { load: 62.5, reps: 7, done: true },
    ], hist, 66);
    expect(flags).toEqual([false, true, false]);
  });
  it('pas de record à la toute première séance', () => {
    expect(recordFlags(bench, [{ load: 60, reps: 8, done: true }], [], 66)).toEqual([false]);
  });
});

describe('affichage des séries', () => {
  it('regroupe', () => {
    expect(formatSets('charge', [{ load: 60, reps: 8 }, { load: 60, reps: 8 }])).toBe('2×8 à 60 kg');
    expect(formatSets('charge', [{ load: 60, reps: 8 }, { load: 60, reps: 7 }])).toBe('8, 7 à 60 kg');
    expect(formatSets('lest', [{ load: 10, reps: 6 }])).toBe('1×6 à +10 kg');
    expect(formatSets('lest', [{ load: 0, reps: 8 }])).toBe('1×8 sans lest');
    expect(formatSets('pdc', [{ load: 0, reps: 15 }, { load: 0, reps: 15 }])).toBe('2×15 reps');
  });
});
