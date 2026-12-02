import type { Ingredient, Pack } from './ingredients';

/** Choisit les paquets les moins chers pour couvrir le besoin (tolérance de 5 %). */
export function choosePacks(ing: Ingredient, grams: number): { items: { pack: Pack; count: number }[]; price: number; bought: number } {
  const packs = [...ing.packs].sort((a, b) => a.size - b.size);
  if (!packs.length || grams <= 0) return { items: [], price: 0, bought: 0 };
  const need = (size: number, g: number) => Math.max(0, Math.ceil(g / size - 0.05));
  if (packs.length === 1) {
    const count = Math.max(1, need(packs[0].size, grams));
    return { items: [{ pack: packs[0], count }], price: count * packs[0].price, bought: count * packs[0].size };
  }
  const [small, large] = [packs[0], packs[packs.length - 1]];
  let best: { items: { pack: Pack; count: number }[]; price: number; n: number; bought: number } | null = null;
  for (let nl = 0; nl <= Math.ceil(grams / large.size); nl++) {
    const ns = need(small.size, grams - nl * large.size);
    if (nl + ns === 0) continue;
    const price = nl * large.price + ns * small.price;
    const n = nl + ns;
    if (!best || price < best.price - 0.001 || (Math.abs(price - best.price) < 0.001 && n < best.n)) {
      const items = [...(nl ? [{ pack: large, count: nl }] : []), ...(ns ? [{ pack: small, count: ns }] : [])];
      best = { items, price, n, bought: nl * large.size + ns * small.size };
    }
  }
  return { items: best!.items, price: best!.price, bought: best!.bought };
}

/** Ingrédients qui se gardent d'une semaine à l'autre (pour déduire les restes). */
export function keepsAWeek(ing: Ingredient): boolean {
  if (['epicerie-salee', 'epicerie-sucree', 'surgeles', 'placard'].includes(ing.aisle)) return true;
  return ['oignon', 'ail', 'carotte', 'pomme-de-terre', 'citron', 'oeuf', 'lait'].includes(ing.id);
}
