import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE } from '../../db/profile';
import { computeTargets } from '../../core/targets';
import { generatePlan, planDays, planStats, swapDish, dayEstimate, assignSlot } from './planner';
import { buildShopping, choosePacks, estimateLeftovers } from './shopping';
import { buildSession } from './session';
import { RECIPES_BY_ID } from './recipes';
import { ingredient } from './ingredients';
import { diffDays } from '../../core/dates';

const base = { profile: DEFAULT_PROFILE, batchDay: '2026-12-13', days: 7, dishes: 4 };

describe('planning du batch', () => {
  it('atteint l’objectif calorique et respecte frigo / congélateur', () => {
    const target = computeTargets(DEFAULT_PROFILE).kcal;
    for (let seed = 1; seed <= 12; seed++) {
      const plan = generatePlan({ ...base, seed });
      const stats = planStats(plan, DEFAULT_PROFILE);
      expect(plan.meals).toHaveLength(14);
      expect(plan.dishes).toHaveLength(4);
      expect(Math.abs(stats.avgKcal - target) / target, `seed ${seed}: ${stats.avgKcal}`).toBeLessThan(0.06);
      expect(stats.avgProt).toBeGreaterThanOrEqual(111);
      for (const m of plan.meals) {
        const r = RECIPES_BY_ID[m.recipeId];
        const offset = diffDays(plan.batchDay, m.day);
        if (m.storage === 'frigo') expect(offset).toBeLessThanOrEqual(r.fridgeDays);
        else expect(r.freezerMonths).toBeGreaterThan(0);
      }
      for (const d of planDays(plan.batchDay, plan.days)) {
        expect(plan.meals.filter((m) => m.day === d)).toHaveLength(2);
      }
      for (const d of plan.dishes) {
        expect(d.portions, d.recipeId).toBeGreaterThanOrEqual(2);
        if (d.role === 'diner') expect(RECIPES_BY_ID[d.recipeId].cold, d.recipeId).toBeFalsy();
      }
    }
  });

  it('reste proche du budget (40 €)', () => {
    const first: number[] = [];
    const used: number[] = [];
    const second: number[] = [];
    for (let seed = 1; seed <= 12; seed++) {
      const w1 = generatePlan({ ...base, seed });
      const w2 = generatePlan({
        ...base,
        batchDay: '2026-12-20',
        seed: seed + 100,
        recent: w1.dishes.map((d) => d.recipeId),
        leftovers: estimateLeftovers(w1, DEFAULT_PROFILE),
      });
      const l1 = buildShopping(w1, DEFAULT_PROFILE, new Set());
      first.push(l1.total);
      used.push(l1.usedValue);
      second.push(buildShopping(w2, DEFAULT_PROFILE, new Set(), w1).total);
    }
    const avg = (a: number[]) => Math.round((a.reduce((s, x) => s + x, 0) / a.length) * 100) / 100;
    console.log(`1re semaine (tout à acheter) : ${first.join(' · ')} → moyenne ${avg(first)} €`);
    console.log(`Valeur réellement mangée      : ${used.join(' · ')} → moyenne ${avg(used)} €`);
    console.log(`2e semaine (avec les restes)  : ${second.join(' · ')} → moyenne ${avg(second)} €`);
    expect(avg(used)).toBeLessThan(45);
    expect(avg(second)).toBeLessThan(50);
  });

  it('exemple de semaine', () => {
    const plan = generatePlan({ ...base, seed: 7 });
    const list = buildShopping(plan, DEFAULT_PROFILE, new Set());
    console.log(
      plan.dishes.map((d) => `${d.role} : ${RECIPES_BY_ID[d.recipeId].name} ×${d.portions} → ${d.kcal} kcal, ${d.prot} g (facteur ${d.factor}${d.extra ? ` + ${d.extra.grams} g ${d.extra.id}` : ''})`).join('\n'),
    );
    console.log(plan.extras.map((e) => `${e.day} ${e.kind} : ${RECIPES_BY_ID[e.recipeId].name}`).join('\n'));
    console.log(planDays(plan.batchDay, plan.days).map((d) => `${d} : ${JSON.stringify(dayEstimate(plan, d, DEFAULT_PROFILE))}`).join('\n'));
    console.log(list.lines.map((l) => `${l.aisle} | ${l.label} | il faut ${l.needText} | achète ${l.buyText} | ${l.price.toFixed(2)} €`).join('\n'));
    console.log(`TOTAL ${list.total} € + placard ${list.stockTotal} € · gainer ${list.gainerGrams} g`);
    const session = buildSession(plan, DEFAULT_PROFILE);
    console.log(session.steps.map((s) => `■ ${s.title}\n  ${(s.lines ?? []).join('\n  ')}`).join('\n'), `\n≈ ${session.minutes} min`);
    expect(list.lines.find((l) => l.key === 'lait')).toBeDefined();
  });

  it('exclut les aliments que tu n’aimes pas et le matériel manquant', () => {
    const p = { ...DEFAULT_PROFILE, dislikes: ['poisson', 'lentilles'], kitchen: { ...DEFAULT_PROFILE.kitchen, four: false } };
    for (let seed = 1; seed <= 6; seed++) {
      const plan = generatePlan({ ...base, profile: p, seed });
      for (const id of [...plan.dishes.map((d) => d.recipeId), ...plan.extras.map((e) => e.recipeId)]) {
        const r = RECIPES_BY_ID[id];
        expect(r.protein, id).not.toBe('thon');
        expect(r.ingredients.some(([i]) => i.startsWith('lentilles')), id).toBe(false);
        expect(r.equipment ?? [], id).not.toContain('four');
      }
    }
  });

  it('même graine = même planning ; changer un plat', () => {
    const a = generatePlan({ ...base, seed: 42 });
    const b = generatePlan({ ...base, seed: 42 });
    expect(a.dishes.map((d) => d.recipeId)).toEqual(b.dishes.map((d) => d.recipeId));
    const swapped = swapDish(a, 0, { ...base, seed: 43 });
    expect(swapped.dishes[0].recipeId).not.toBe(a.dishes[0].recipeId);
    expect(swapped.meals).toHaveLength(14);
  });

  it('les plats qui ne se congèlent pas sont mangés en début de semaine', () => {
    const tortilla = RECIPES_BY_ID['tortilla-espagnole'];
    const chili = RECIPES_BY_ID['chili-con-carne'];
    const res = assignSlot([chili, tortilla], 7)!;
    expect(res.slice(0, 3)).toContain(1);
    expect(res.slice(3).every((j) => j === 0)).toBe(true);
    expect(assignSlot([tortilla], 7)).toBeNull();
  });

  it('choisit les paquets les moins chers', () => {
    const oeufs = ingredient('oeuf');
    expect(choosePacks(oeufs, 14 * 55).price).toBeCloseTo(2.99 + 1.69, 2);
    const riz = ingredient('riz');
    expect(choosePacks(riz, 1020).items[0].count).toBe(1);
  });
});
