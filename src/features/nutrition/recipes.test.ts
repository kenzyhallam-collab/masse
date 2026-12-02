import { describe, expect, it } from 'vitest';
import { ALL_INGREDIENTS, INGREDIENTS } from './ingredients';
import { RECIPES } from './recipes';
import { checkRecipe, fmtLine, portionCost, portionMacros, scaleRecipe, scaleText } from './nutrition';
import { DEFAULT_PROFILE } from '../../db/profile';

const FORBIDDEN = /\b(porc|cochon|jambon|lardons?|bacon|chorizo|saucisson|g[ée]latine|vins?|bi[èe]re|rhum|alcool|marsala|amaretto|mirin|kirsch|cognac|whisky|liqueur|saindoux)\b/i;

describe('banque de recettes', () => {
  it('contient au moins 40 recettes, dont tes 4 favoris', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(40);
    const names = RECIPES.map((r) => r.name.toLowerCase());
    for (const fav of ['pancakes au gainer', 'tiramisu', 'crème skyr + gainer', 'smoothie banane-avoine']) {
      expect(names.some((n) => n.includes(fav))).toBe(true);
    }
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length);
  });

  it('tous les ingrédients existent', () => {
    for (const r of RECIPES) for (const [id] of r.ingredients) expect(INGREDIENTS[id], `${r.id} → ${id}`).toBeDefined();
  });

  it('halal : aucun ingrédient interdit, viandes marquées halal', () => {
    for (const ing of ALL_INGREDIENTS) {
      const label = `${ing.name} ${ing.shopName ?? ''}`.replace(/sans alcool/gi, '');
      expect(FORBIDDEN.test(label), ing.id).toBe(false);
      if (/poulet|boeuf|bœuf|dinde|agneau|viande/i.test(ing.name)) expect(ing.halal, ing.id).toBe(true);
    }
  });

  it('valeurs par portion cohérentes', () => {
    const rows = RECIPES.map((r) => {
      const m = portionMacros(r);
      return { id: r.id, kcal: Math.round(m.kcal), prot: Math.round(m.prot), cout: Math.round(portionCost(r) * 100) / 100 };
    });
    console.table(rows);
    for (const r of RECIPES) {
      const m = portionMacros(r);
      if (r.category === 'plat') {
        expect(m.kcal, r.id).toBeGreaterThan(400);
        expect(m.kcal, r.id).toBeLessThan(950);
        expect(m.prot, r.id).toBeGreaterThanOrEqual(20);
        expect(r.fridgeDays, r.id).toBeLessThanOrEqual(3);
      } else {
        expect(m.kcal, r.id).toBeGreaterThan(100);
        expect(m.kcal, r.id).toBeLessThan(700);
      }
    }
  });

  it('mise à l’échelle et affichage des quantités', () => {
    const couscous = RECIPES.find((r) => r.id === 'couscous-poulet')!;
    const lines = scaleRecipe(couscous, 2);
    const map = Object.fromEntries(lines.map((l) => [l.id, fmtLine(l)]));
    expect(map['poulet-cuisse']).toBe('1 kg');
    expect(map['oignon']).toBe('3 oignons');
    expect(map['huile']).toBe('6 c. à soupe');
    expect(map['pois-chiches']).toBe('530 g (≈ 2 boîtes)');
    expect(map['ras-el-hanout']).toBe('4 c. à café');
    expect(scaleText('½ c. à café', 3)).toBe('1 ½ c. à café');
  });

  it('exclut selon allergies, goûts et matériel', () => {
    const lasagnes = RECIPES.find((r) => r.id === 'lasagnes-boeuf')!;
    expect(checkRecipe(lasagnes, DEFAULT_PROFILE).ok).toBe(true);
    expect(checkRecipe(lasagnes, { ...DEFAULT_PROFILE, kitchen: { ...DEFAULT_PROFILE.kitchen, four: false } }).ok).toBe(false);
    expect(checkRecipe(lasagnes, { ...DEFAULT_PROFILE, allergies: ['lactose'] }).ok).toBe(false);
    const thon = RECIPES.find((r) => r.id === 'pates-thon-tomate')!;
    expect(checkRecipe(thon, { ...DEFAULT_PROFILE, dislikes: ['poisson'] }).ok).toBe(false);
    const oignon = checkRecipe(thon, { ...DEFAULT_PROFILE, dislikes: ['oignons'] });
    expect(oignon.ok).toBe(true);
    expect(oignon.removable).toContain('oignon');
    const tiramisu = RECIPES.find((r) => r.id === 'tiramisu-skyr-gainer')!;
    expect(checkRecipe(tiramisu, { ...DEFAULT_PROFILE, allergies: ['œufs'] }).ok).toBe(false);
  });
});
