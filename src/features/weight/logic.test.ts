import { describe, expect, it } from 'vitest';
import type { Adjustment, WeightEntry } from '../../db/types';
import { addDays } from '../../core/dates';
import { decideWeek, nextWeighDay, phaseWeeks, weekStats, weighInState } from './logic';

const P = { start: '2026-12-13', end: '2027-01-31', weighDays: [1, 3, 5, 0] };

/** 4 pesées dans la semaine du lundi `week`, autour de `avg`. */
function week(weekMonday: string, avg: number, n = 4): WeightEntry[] {
  const offsets = [0, 2, 4, 6].slice(0, n);
  const noise = [0.3, -0.2, 0.1, -0.2].slice(0, n);
  const adj = noise.reduce((s, x) => s + x, 0) / n;
  return offsets.map((o, i) => ({ day: addDays(weekMonday, o), kg: Math.round((avg + noise[i] - adj) * 100) / 100, createdAt: '' }));
}

const W = phaseWeeks(P);

function run(entries: WeightEntry[], kcal = 2880) {
  const history: Adjustment[] = [];
  let k = kcal;
  for (const w of [W.baseline, ...W.weeks]) {
    if (!entries.some((e) => e.day >= w && e.day <= addDays(w, 6))) break;
    const d = decideWeek(w, entries, P, history, k);
    history.push({ week: w, at: '', ...d, kcalBefore: k, kcalAfter: k + d.delta });
    k += d.delta;
  }
  return history;
}

describe('semaines de la prise de masse', () => {
  it('semaine de départ = 7-13 déc., puis 7 semaines', () => {
    expect(W.baseline).toBe('2026-12-07');
    expect(W.weeks[0]).toBe('2026-12-14');
    expect(W.weeks).toHaveLength(7);
    expect(W.weeks[6]).toBe('2027-01-25');
  });
  it('moyenne de la semaine', () => {
    const s = weekStats(week('2026-12-07', 65.6), '2026-12-07');
    expect(s.count).toBe(4);
    expect(s.avg).toBeCloseTo(65.6, 2);
  });
});

describe('ajustements', () => {
  it('ignore la 1re semaine même avec +1 kg (eau, créatine)', () => {
    const h = run([...week('2026-12-07', 65.5), ...week('2026-12-14', 66.5)]);
    expect(h[0].verdict).toBe('depart');
    expect(h[1].verdict).toBe('premiere-semaine');
    expect(h[1].delta).toBe(0);
  });

  it('dans l’objectif : rien ne change', () => {
    const h = run([...week('2026-12-07', 65.5), ...week('2026-12-14', 66.2), ...week('2026-12-21', 66.5), ...week('2026-12-28', 66.8)]);
    expect(h.slice(2).map((x) => x.verdict)).toEqual(['objectif', 'objectif']);
    expect(h.every((x) => x.delta === 0)).toBe(true);
  });

  it('trop rapide (+0,6 kg en une semaine) : −150 kcal', () => {
    const h = run([...week('2026-12-07', 65.5), ...week('2026-12-14', 66.2), ...week('2026-12-21', 66.8)]);
    expect(h[2].verdict).toBe('trop-rapide');
    expect(h[2].delta).toBe(-150);
    expect(h[2].text.replace(/\s/g, ' ')).toContain('de 2 880 à 2 730 kcal');
  });

  it('stagnation sur 2 semaines : +150 kcal, puis on attend 2 semaines', () => {
    const h = run([
      ...week('2026-12-07', 65.5),
      ...week('2026-12-14', 66.0),
      ...week('2026-12-21', 66.05),
      ...week('2026-12-28', 66.1),
      ...week('2027-01-04', 66.1),
      ...week('2027-01-11', 66.12),
    ]);
    expect(h[2].verdict).toBe('a-surveiller');
    expect(h[3].verdict).toBe('trop-lent');
    expect(h[3].delta).toBe(150);
    expect(h[3].kcalAfter).toBe(3030);
    // semaine suivante : délai de 2 semaines après la hausse
    expect(h[4].delta).toBe(0);
    // 2 semaines après : toujours bloqué → nouvel ajustement
    expect(h[5].delta).toBe(150);
  });

  it('perte de poids sur 2 semaines : +200 kcal', () => {
    const h = run([...week('2026-12-07', 65.5), ...week('2026-12-14', 66.0), ...week('2026-12-21', 65.8), ...week('2026-12-28', 65.7)]);
    expect(h[3].verdict).toBe('perte');
    expect(h[3].delta).toBe(200);
  });

  it('pas assez de pesées : on ne touche à rien', () => {
    const h = run([...week('2026-12-07', 65.5), ...week('2026-12-14', 66.0), ...week('2026-12-21', 67.5, 2)]);
    expect(h[2].verdict).toBe('pas-assez');
    expect(h[2].delta).toBe(0);
  });
});

describe('rappel de pesée', () => {
  it('demande le matin des jours de pesée', () => {
    expect(weighInState(P, '2026-12-07', 8, [])).toBe('demander'); // lundi
    expect(weighInState(P, '2026-12-08', 8, [])).toBe('rien'); // mardi
    expect(weighInState(P, '2026-12-07', 18, [])).toBe('rien');
    expect(weighInState(P, '2026-12-07', 8, [{ day: '2026-12-07', kg: 65, createdAt: '' }])).toBe('fait');
    expect(nextWeighDay(P, '2026-12-07')).toBe('2026-12-09');
  });
});
