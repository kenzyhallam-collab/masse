// Ordre de préparation du batch du dimanche : on lance d'abord ce qui cuit longtemps
// sans surveillance (four, mijotage), on cuit tous les féculents d'un coup, on finit par
// les plats rapides, puis refroidissement, mise en boîtes et rangement.

import type { Plan } from '../../db/types';
import { fmtDay } from '../../core/dates';
import { fmtNum } from '../../core/format';
import { ingredient } from './ingredients';
import { describeLine } from './nutrition';
import { dishLines, planStats } from './planner';
import { RECIPES_BY_ID, type Recipe } from './recipes';
import type { Profile } from '../../db/types';

export interface SessionStep {
  id: string;
  title: string;
  lines?: string[];
  steps?: string[];
  recipeId?: string;
}

const dayShort = (d: string) => fmtDay(d).split(' ')[0].replace('.', '');

export function buildSession(plan: Plan, p: Profile): { steps: SessionStep[]; minutes: number } {
  const steps: SessionStep[] = [];
  const stats = planStats(plan, p);
  const dishRecipes = plan.dishes.map((d) => ({ dish: d, r: RECIPES_BY_ID[d.recipeId] }));
  const batchExtras = [...new Set(plan.extras.map((e) => e.recipeId))]
    .map((id) => RECIPES_BY_ID[id])
    .filter((r) => r.batch);

  steps.push({
    id: 'avant',
    title: 'Avant de commencer (5 min)',
    lines: [
      `Sors ${stats.boxes} boîtes (ou des sacs congélation) et de quoi écrire les étiquettes.`,
      'Lave et égoutte les légumes frais. Laisse les surgelés au congélateur jusqu’au moment de les utiliser.',
      'Lis les recettes une fois en entier : l’ordre ci-dessous te fait gagner du temps.',
    ],
  });

  // Féculents communs : riz, pâtes, semoule de plusieurs plats → une seule cuisson
  for (const starch of ['riz', 'pates'] as const) {
    const users = dishRecipes.filter(({ r }) => r.ingredients.some(([id]) => id === starch));
    if (users.length < 2) continue;
    const total = users.reduce((s, { dish }) => s + (dishLines(dish).find((l) => l.id === starch)?.grams ?? 0), 0);
    steps.push({
      id: `feculent-${starch}`,
      title: starch === 'riz' ? `Astuce : cuis tout le riz d’un coup (${fmtNum(total / 1000, 2)} kg cru)` : `Astuce : cuis toutes les pâtes d’un coup (${fmtNum(total / 1000, 2)} kg crues)`,
      lines: [
        `Pour : ${users.map(({ r }) => r.name).join(' + ')}.`,
        starch === 'riz'
          ? 'Grande casserole : 2 volumes d’eau salée pour 1 volume de riz, 12 min à couvert. Étale-le ensuite sur une plaque pour qu’il refroidisse vite.'
          : 'Grande casserole d’eau salée : 2 min de moins que le temps indiqué. Égoutte et ajoute un filet d’huile pour qu’elles ne collent pas.',
        'Ensuite, partage-le entre les plats selon les quantités indiquées dans chaque recette.',
      ],
    });
  }

  // Ordre : cuissons longues sans surveillance d'abord, puis le reste
  const order: { r: Recipe; dishIndex?: number }[] = [
    ...dishRecipes.map(({ r }, i) => ({ r, dishIndex: i })),
    ...batchExtras.map((r) => ({ r })),
  ].sort((a, b) => {
    const pa = a.r.passive ? 0 : 1;
    const pb = b.r.passive ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return b.r.cookMin - a.r.cookMin;
  });

  order.forEach(({ r, dishIndex }, idx) => {
    const dish = dishIndex !== undefined ? plan.dishes[dishIndex] : undefined;
    const lines = dish ? dishLines(dish).map(describeLine) : [];
    const extraNote = dish?.extra
      ? [`Dont ${dish.extra.grams * dish.portions} g de ${ingredient(dish.extra.id).name} en plus, pour les grosses portions du dîner.`]
      : [];
    const extraCount = plan.extras.filter((e) => e.recipeId === r.id).length;
    steps.push({
      id: `recette-${r.id}`,
      recipeId: r.id,
      title: `${idx + 1}. ${r.passive ? 'Lance' : 'Prépare'} : ${r.name}${dish ? ` (${dish.portions} boîtes)` : extraCount ? ` (${extraCount} portions)` : ''}`,
      lines: [...lines, ...extraNote, ...(r.passive && idx < order.length - 1 ? ['Pendant que ça cuit, passe à la recette suivante.'] : [])],
      steps: r.steps,
    });
  });

  steps.push({
    id: 'refroidir',
    title: 'Refroidissement (30 min max)',
    lines: [
      'Laisse tiédir les plats à découvert, pas plus de 30 min à 1 h.',
      'Range-les au frigo ou au congélateur dans les 2 heures après la cuisson (règle d’hygiène).',
    ],
  });

  const boxLines = plan.dishes.map((d) => {
    const r = RECIPES_BY_ID[d.recipeId];
    const meals = plan.meals.filter((m) => m.recipeId === d.recipeId && m.slot === d.role);
    const fridge = meals.filter((m) => m.storage === 'frigo').map((m) => dayShort(m.day));
    const freezer = meals.filter((m) => m.storage === 'congelateur').map((m) => dayShort(m.day));
    return `${r.name} → ${d.portions} parts égales : ${fridge.length ? `frigo (${fridge.join(', ')})` : ''}${fridge.length && freezer.length ? ' · ' : ''}${freezer.length ? `congélateur (${freezer.join(', ')})` : ''}`;
  });
  steps.push({
    id: 'boites',
    title: 'Mise en boîtes',
    lines: [
      ...boxLines,
      'Écris sur chaque boîte : le nom du plat, le jour où tu le manges et la date du jour.',
      'Astuce place : au congélateur, des sacs zip remplis à plat prennent 3 fois moins de place.',
    ],
  });
  steps.push({
    id: 'rangement',
    title: 'Rangement et rappels',
    lines: [
      `Frigo : ${stats.fridgeBoxes} boîtes (à manger dans les 3 jours). Congélateur : ${stats.freezerBoxes} boîtes.`,
      'Chaque soir, sors du congélateur le plat du lendemain et mets-le au frigo : l’appli te le rappelle.',
      'Réchauffe jusqu’à ce que ce soit bien chaud au cœur, et ne recongèle jamais un plat décongelé.',
    ],
  });

  return { steps, minutes: stats.minutes };
}
