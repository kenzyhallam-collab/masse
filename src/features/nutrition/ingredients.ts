// Ingrédients : valeurs nutritionnelles pour 100 g (ou 100 ml), d'après la table Ciqual (ANSES),
// et prix ESTIMÉS en supermarché discount (Lidl, Leclerc, Aldi…), fin 2026.
// Halal : aucune viande de porc, aucun dérivé (gélatine…), aucun alcool. Les viandes sont à acheter halal.

export type Aisle =
  | 'fruits-legumes'
  | 'boucherie'
  | 'cremerie'
  | 'epicerie-salee'
  | 'epicerie-sucree'
  | 'boulangerie'
  | 'surgeles'
  | 'placard'
  | 'complements';

/** Ordre de passage habituel dans un supermarché. */
export const AISLES: { id: Aisle; label: string; emoji: string }[] = [
  { id: 'fruits-legumes', label: 'Fruits & légumes', emoji: '🥕' },
  { id: 'boucherie', label: 'Boucherie – volaille (halal)', emoji: '🍗' },
  { id: 'cremerie', label: 'Crèmerie & œufs', emoji: '🥛' },
  { id: 'epicerie-salee', label: 'Épicerie salée', emoji: '🥫' },
  { id: 'epicerie-sucree', label: 'Épicerie sucrée', emoji: '🥣' },
  { id: 'boulangerie', label: 'Pain', emoji: '🍞' },
  { id: 'surgeles', label: 'Surgelés', emoji: '❄️' },
  { id: 'placard', label: 'Placard (dure plusieurs semaines)', emoji: '🧂' },
  { id: 'complements', label: 'Compléments', emoji: '💪' },
];

export interface Pack {
  /** contenance en g (ou ml) */
  size: number;
  label: string;
  /** prix estimé en € */
  price: number;
}

export interface Ingredient {
  id: string;
  name: string;
  /** pour les ingrédients comptés à la pièce */
  plural?: string;
  /** nom dans la liste de courses, si différent */
  shopName?: string;
  aisle: Aisle;
  /** [kcal, protéines, glucides, lipides] pour 100 g ou 100 ml */
  per100: [number, number, number, number];
  unit: 'g' | 'ml' | 'piece';
  /** poids d'une pièce (œuf, banane, oignon…) */
  pieceG?: number;
  /** pour afficher les petites quantités en cuillères à soupe */
  spoonG?: number;
  packs: Pack[];
  /** se garde plusieurs semaines (huile, épices…) : compté à part dans le budget */
  stock?: boolean;
  /** viande : à acheter halal */
  halal?: boolean;
  /** peut être retiré si tu n'aimes pas (oignon, ail, épices…) */
  optional?: boolean;
  allergens?: string[];
  /** mots qui servent à reconnaître les aliments que tu n'aimes pas */
  keywords?: string[];
  note?: string;
}

const SPICE = (id: string, name: string): Ingredient => ({
  id,
  name,
  aisle: 'placard',
  per100: [0, 0, 0, 0],
  unit: 'g',
  packs: [{ size: 40, label: 'pot', price: 1.29 }],
  stock: true,
  optional: true,
});

const LIST: Ingredient[] = [
  // ---------- Fruits & légumes ----------
  { id: 'oignon', name: 'oignon', plural: 'oignons', aisle: 'fruits-legumes', per100: [40, 1.2, 7.5, 0.2], unit: 'piece', pieceG: 100, packs: [{ size: 1000, label: 'filet de 1 kg', price: 1.49 }], optional: true },
  { id: 'ail', name: "gousse d'ail", plural: "gousses d'ail", shopName: 'Ail', aisle: 'fruits-legumes', per100: [131, 5.8, 23, 0.5], unit: 'piece', pieceG: 5, packs: [{ size: 50, label: '1 tête (10 gousses)', price: 0.6 }], optional: true },
  { id: 'carotte', name: 'carotte', plural: 'carottes', aisle: 'fruits-legumes', per100: [36, 0.8, 6.6, 0.2], unit: 'piece', pieceG: 100, packs: [{ size: 1000, label: 'sachet de 1 kg', price: 1.19 }] },
  { id: 'courgette', name: 'courgette', plural: 'courgettes', aisle: 'fruits-legumes', per100: [16, 1.3, 1.4, 0.4], unit: 'piece', pieceG: 250, packs: [{ size: 250, label: '1 courgette (au poids)', price: 0.65 }] },
  { id: 'pomme-de-terre', name: 'pommes de terre', shopName: 'Pommes de terre', aisle: 'fruits-legumes', per100: [80, 2, 17, 0.1], unit: 'g', packs: [{ size: 1000, label: 'sachet de 1 kg', price: 1.49 }, { size: 2500, label: 'filet de 2,5 kg', price: 2.99 }], keywords: ['patate'] },
  { id: 'banane', name: 'banane', plural: 'bananes', aisle: 'fruits-legumes', per100: [90, 1.1, 20, 0.3], unit: 'piece', pieceG: 120, packs: [{ size: 120, label: '1 banane (au poids)', price: 0.23 }] },
  { id: 'citron', name: 'citron', plural: 'citrons', aisle: 'fruits-legumes', per100: [33, 0.8, 3, 0.5], unit: 'piece', pieceG: 100, packs: [{ size: 400, label: 'filet de 4', price: 1.49 }], optional: true },

  // ---------- Boucherie (halal) ----------
  { id: 'poulet-filet', name: 'blanc de poulet', shopName: 'Blancs de poulet', aisle: 'boucherie', per100: [112, 23.6, 0, 1.6], unit: 'g', halal: true, packs: [{ size: 500, label: 'barquette de 500 g', price: 6.29 }, { size: 1000, label: 'barquette de 1 kg', price: 10.9 }], keywords: ['poulet', 'volaille', 'viande'] },
  { id: 'poulet-cuisse', name: 'hauts de cuisse de poulet désossés', shopName: 'Hauts de cuisse de poulet désossés (sans peau)', aisle: 'boucherie', per100: [135, 19, 0, 6.5], unit: 'g', halal: true, packs: [{ size: 500, label: 'barquette de 500 g', price: 4.79 }, { size: 1000, label: 'barquette de 1 kg', price: 8.49 }], keywords: ['poulet', 'volaille', 'viande'] },
  { id: 'boeuf-hache', name: 'bœuf haché 5 %', shopName: 'Steaks hachés 5 % MG', aisle: 'boucherie', per100: [125, 21, 0, 4.7], unit: 'g', halal: true, packs: [{ size: 500, label: '4 steaks de 125 g', price: 5.79 }, { size: 1000, label: '10 steaks de 100 g (surgelés)', price: 9.99 }], keywords: ['boeuf', 'steak', 'viande hachee', 'viande'] },
  { id: 'dinde', name: 'escalopes de dinde', shopName: 'Escalopes de dinde', aisle: 'boucherie', per100: [105, 23.5, 0, 1.2], unit: 'g', halal: true, packs: [{ size: 500, label: 'barquette de 500 g', price: 5.49 }], keywords: ['dinde', 'volaille', 'viande'] },

  // ---------- Crèmerie & œufs ----------
  { id: 'oeuf', name: 'œuf', plural: 'œufs', aisle: 'cremerie', per100: [143, 12.6, 0.7, 9.9], unit: 'piece', pieceG: 55, packs: [{ size: 330, label: 'boîte de 6', price: 1.69 }, { size: 660, label: 'boîte de 12', price: 2.99 }], allergens: ['oeufs'], keywords: ['oeuf'] },
  { id: 'lait', name: 'lait demi-écrémé', shopName: 'Lait demi-écrémé', aisle: 'cremerie', per100: [46, 3.3, 4.8, 1.6], unit: 'ml', packs: [{ size: 1000, label: 'brique de 1 L', price: 0.99 }], allergens: ['lactose'], keywords: ['lait'] },
  { id: 'skyr', name: 'skyr nature', shopName: 'Skyr nature', aisle: 'cremerie', per100: [60, 10.5, 4, 0.2], unit: 'g', packs: [{ size: 500, label: 'pot de 500 g', price: 1.69 }], allergens: ['lactose'], keywords: ['yaourt', 'laitage'] },
  { id: 'fromage-blanc', name: 'fromage blanc 3 %', shopName: 'Fromage blanc 3 %', aisle: 'cremerie', per100: [76, 7.3, 4, 3.2], unit: 'g', packs: [{ size: 500, label: 'pot de 500 g', price: 1.29 }, { size: 1000, label: 'pot de 1 kg', price: 2.09 }], allergens: ['lactose'], keywords: ['fromage', 'laitage'] },
  { id: 'emmental', name: 'emmental râpé', shopName: 'Emmental râpé', aisle: 'cremerie', per100: [382, 28.5, 0.5, 29.5], unit: 'g', packs: [{ size: 200, label: 'sachet de 200 g', price: 2.19 }, { size: 500, label: 'sachet de 500 g', price: 4.99 }], allergens: ['lactose'], keywords: ['fromage'], note: 'Si tu fais attention à la présure, prends un fromage à présure microbienne (indiqué sur le paquet).' },
  { id: 'creme', name: 'crème fraîche légère 15 %', shopName: 'Crème fraîche légère 15 %', aisle: 'cremerie', per100: [160, 3, 4, 15], unit: 'g', packs: [{ size: 200, label: 'pot de 20 cl', price: 1.15 }], allergens: ['lactose'], keywords: ['creme'] },
  { id: 'beurre', name: 'beurre doux', shopName: 'Beurre doux', aisle: 'cremerie', per100: [740, 0.7, 0.6, 82], unit: 'g', packs: [{ size: 250, label: 'plaquette de 250 g', price: 2.49 }], stock: true, allergens: ['lactose'] },

  // ---------- Épicerie salée ----------
  { id: 'riz', name: 'riz long', shopName: 'Riz long', aisle: 'epicerie-salee', per100: [352, 7, 77.8, 0.6], unit: 'g', packs: [{ size: 1000, label: 'paquet de 1 kg', price: 1.69 }] },
  { id: 'pates', name: 'pâtes', shopName: 'Pâtes (penne, spaghetti…)', aisle: 'epicerie-salee', per100: [357, 12, 71, 1.5], unit: 'g', packs: [{ size: 500, label: 'paquet de 500 g', price: 0.79 }, { size: 1000, label: 'paquet de 1 kg', price: 1.39 }], allergens: ['gluten'] },
  { id: 'semoule', name: 'semoule moyenne', shopName: 'Semoule moyenne', aisle: 'epicerie-salee', per100: [360, 12, 73, 1.5], unit: 'g', packs: [{ size: 1000, label: 'paquet de 1 kg', price: 1.59 }], allergens: ['gluten'] },
  { id: 'lasagnes', name: 'feuilles de lasagne', shopName: 'Feuilles de lasagne', aisle: 'epicerie-salee', per100: [357, 12, 71, 1.5], unit: 'g', packs: [{ size: 500, label: 'paquet de 500 g', price: 1.29 }], allergens: ['gluten'], keywords: ['pates'] },
  { id: 'tomates-concassees', name: 'tomates concassées', shopName: 'Tomates concassées (boîte)', aisle: 'epicerie-salee', per100: [25, 1.2, 3.7, 0.2], unit: 'g', packs: [{ size: 400, label: 'boîte de 400 g', price: 0.79 }], keywords: ['tomate'] },
  { id: 'concentre-tomate', name: 'concentré de tomate', shopName: 'Concentré de tomate', aisle: 'epicerie-salee', per100: [90, 4, 15, 0.5], unit: 'g', spoonG: 15, packs: [{ size: 140, label: 'petite boîte de 140 g', price: 0.69 }], keywords: ['tomate'] },
  { id: 'pois-chiches', name: 'pois chiches (égouttés)', shopName: 'Pois chiches (boîte)', aisle: 'epicerie-salee', per100: [120, 7, 15, 2.5], unit: 'g', packs: [{ size: 265, label: 'boîte de 400 g (265 g égouttés)', price: 0.89 }] },
  { id: 'haricots-rouges', name: 'haricots rouges (égouttés)', shopName: 'Haricots rouges (boîte)', aisle: 'epicerie-salee', per100: [105, 7.5, 13.5, 0.5], unit: 'g', packs: [{ size: 250, label: 'boîte de 400 g (250 g égouttés)', price: 0.89 }], keywords: ['haricots'] },
  { id: 'haricots-blancs', name: 'haricots blancs (égouttés)', shopName: 'Haricots blancs (boîte)', aisle: 'epicerie-salee', per100: [100, 7, 13, 0.5], unit: 'g', packs: [{ size: 265, label: 'boîte de 400 g (265 g égouttés)', price: 0.89 }], keywords: ['haricots'] },
  { id: 'lentilles-vertes', name: 'lentilles vertes', shopName: 'Lentilles vertes', aisle: 'epicerie-salee', per100: [336, 25.4, 48.8, 1.4], unit: 'g', packs: [{ size: 500, label: 'sachet de 500 g', price: 1.59 }], keywords: ['lentilles'] },
  { id: 'lentilles-corail', name: 'lentilles corail', shopName: 'Lentilles corail', aisle: 'epicerie-salee', per100: [340, 24, 52, 1.5], unit: 'g', packs: [{ size: 500, label: 'sachet de 500 g', price: 1.99 }], keywords: ['lentilles'] },
  { id: 'thon', name: 'thon au naturel (égoutté)', shopName: 'Thon au naturel (boîtes)', aisle: 'epicerie-salee', per100: [116, 26, 0, 1], unit: 'g', packs: [{ size: 104, label: '1 boîte (104 g égouttés)', price: 1.69 }, { size: 312, label: 'lot de 3 boîtes', price: 4.49 }], allergens: ['poisson'], keywords: ['poisson'] },
  { id: 'mais', name: 'maïs doux (égoutté)', shopName: 'Maïs doux (boîte)', aisle: 'epicerie-salee', per100: [95, 2.9, 16, 1.5], unit: 'g', packs: [{ size: 285, label: 'boîte (285 g égouttés)', price: 0.89 }] },
  { id: 'lait-coco', name: 'lait de coco', shopName: 'Lait de coco (boîte)', aisle: 'epicerie-salee', per100: [180, 1.6, 3, 18], unit: 'ml', packs: [{ size: 400, label: 'boîte de 400 ml', price: 1.49 }], keywords: ['coco'] },
  { id: 'tortilla', name: 'tortilla de blé', plural: 'tortillas de blé', shopName: 'Tortillas de blé (wraps)', aisle: 'epicerie-salee', per100: [300, 8.5, 50, 7], unit: 'piece', pieceG: 62, packs: [{ size: 496, label: 'paquet de 8', price: 1.79 }], allergens: ['gluten'], keywords: ['wrap'] },
  { id: 'sauce-soja', name: 'sauce soja', shopName: 'Sauce soja halal (sans alcool)', aisle: 'placard', per100: [60, 8, 6, 0], unit: 'ml', spoonG: 15, packs: [{ size: 150, label: 'bouteille de 150 ml', price: 2.29 }], stock: true, allergens: ['soja', 'gluten'], note: 'Prends-la certifiée halal ou « sans alcool » : beaucoup de sauces soja en contiennent un peu.' },

  // ---------- Épicerie sucrée ----------
  { id: 'avoine', name: "flocons d'avoine", shopName: "Flocons d'avoine", aisle: 'epicerie-sucree', per100: [367, 13.5, 58.7, 7], unit: 'g', packs: [{ size: 500, label: 'paquet de 500 g', price: 1.19 }, { size: 1000, label: 'paquet de 1 kg', price: 2.19 }], allergens: ['gluten'], keywords: ['avoine'] },
  { id: 'boudoirs', name: 'biscuit à la cuillère', plural: 'biscuits à la cuillère', shopName: 'Biscuits à la cuillère (boudoirs)', aisle: 'epicerie-sucree', per100: [390, 8, 80, 4], unit: 'piece', pieceG: 6, packs: [{ size: 175, label: 'paquet de 30', price: 1.49 }], allergens: ['gluten', 'oeufs'], keywords: ['biscuit'] },
  { id: 'petits-beurre', name: 'petit-beurre', plural: 'petits-beurre', shopName: 'Petits-beurre', aisle: 'epicerie-sucree', per100: [440, 7, 74, 12], unit: 'piece', pieceG: 8.3, packs: [{ size: 200, label: 'paquet de 200 g', price: 0.99 }], allergens: ['gluten', 'lactose'], keywords: ['biscuit'] },
  { id: 'confiture', name: 'confiture de fraises', shopName: 'Confiture de fraises', aisle: 'placard', per100: [250, 0.4, 61, 0.1], unit: 'g', spoonG: 15, packs: [{ size: 370, label: 'pot de 370 g', price: 1.79 }], stock: true },
  { id: 'beurre-cacahuete', name: 'beurre de cacahuète', shopName: 'Beurre de cacahuète', aisle: 'placard', per100: [600, 25, 14, 50], unit: 'g', spoonG: 15, packs: [{ size: 350, label: 'pot de 350 g', price: 2.49 }], stock: true, allergens: ['arachides'], keywords: ['cacahuete'] },
  { id: 'miel', name: 'miel', shopName: 'Miel', aisle: 'placard', per100: [327, 0.4, 81, 0], unit: 'g', spoonG: 15, packs: [{ size: 250, label: 'pot de 250 g', price: 2.99 }], stock: true },
  { id: 'cacao', name: 'cacao en poudre non sucré', shopName: 'Cacao en poudre non sucré', aisle: 'placard', per100: [380, 20, 15, 21], unit: 'g', spoonG: 6, packs: [{ size: 250, label: 'boîte de 250 g', price: 2.99 }], stock: true, keywords: ['chocolat'] },
  { id: 'sucre', name: 'sucre', shopName: 'Sucre', aisle: 'placard', per100: [400, 0, 100, 0], unit: 'g', spoonG: 12, packs: [{ size: 1000, label: 'paquet de 1 kg', price: 1.19 }], stock: true },
  { id: 'sucre-vanille', name: 'sachet de sucre vanillé', plural: 'sachets de sucre vanillé', shopName: 'Sucre vanillé', aisle: 'placard', per100: [400, 0, 100, 0], unit: 'piece', pieceG: 7.5, packs: [{ size: 75, label: 'boîte de 10 sachets', price: 0.99 }], stock: true, note: "Plutôt que l'extrait de vanille, qui contient souvent de l'alcool." },
  { id: 'farine', name: 'farine de blé', shopName: 'Farine de blé', aisle: 'placard', per100: [345, 10, 72, 1.2], unit: 'g', spoonG: 10, packs: [{ size: 1000, label: 'paquet de 1 kg', price: 0.99 }], stock: true, allergens: ['gluten'] },
  { id: 'huile', name: 'huile', shopName: 'Huile (tournesol ou colza)', aisle: 'placard', per100: [900, 0, 0, 100], unit: 'g', spoonG: 10, packs: [{ size: 1000, label: 'bouteille de 1 L', price: 2.49 }], stock: true },
  { id: 'bouillon', name: 'cube de bouillon de légumes', plural: 'cubes de bouillon de légumes', shopName: 'Bouillon de légumes (cubes)', aisle: 'placard', per100: [250, 10, 20, 15], unit: 'piece', pieceG: 10, packs: [{ size: 100, label: 'boîte de 10 cubes', price: 1.29 }], stock: true, optional: true, note: 'Bouillon de légumes : évite les bouillons de volaille ou de bœuf, rarement halal.' },
  { id: 'cafe', name: 'café', shopName: 'Café soluble', aisle: 'placard', per100: [0, 0, 0, 0], unit: 'g', packs: [{ size: 100, label: 'pot de 100 g', price: 3.49 }], stock: true },
  { id: 'levure', name: 'levure chimique', shopName: 'Levure chimique', aisle: 'placard', per100: [0, 0, 0, 0], unit: 'g', packs: [{ size: 110, label: 'boîte de 10 sachets', price: 0.89 }], stock: true },
  SPICE('ras-el-hanout', 'ras el hanout'),
  SPICE('cumin', 'cumin'),
  SPICE('paprika', 'paprika'),
  SPICE('curry', 'curry'),
  SPICE('curcuma', 'curcuma'),
  SPICE('gingembre', 'gingembre moulu'),
  SPICE('cannelle', 'cannelle'),
  SPICE('herbes-provence', 'herbes de Provence'),
  SPICE('muscade', 'muscade'),
  SPICE('piment', 'piment'),

  // ---------- Pain ----------
  { id: 'pain-de-mie', name: 'tranche de pain de mie', plural: 'tranches de pain de mie', shopName: 'Pain de mie', aisle: 'boulangerie', per100: [265, 8.5, 47, 4], unit: 'piece', pieceG: 25, packs: [{ size: 500, label: 'paquet de 500 g', price: 1.29 }], allergens: ['gluten'], keywords: ['pain'] },

  // ---------- Surgelés ----------
  { id: 'fruits-rouges', name: 'fruits rouges surgelés', shopName: 'Fruits rouges surgelés', aisle: 'surgeles', per100: [45, 1, 7.5, 0.4], unit: 'g', packs: [{ size: 750, label: 'sachet de 750 g', price: 3.49 }], keywords: ['fruits rouges'] },
  { id: 'haricots-verts', name: 'haricots verts surgelés', shopName: 'Haricots verts surgelés', aisle: 'surgeles', per100: [28, 1.9, 3.6, 0.2], unit: 'g', packs: [{ size: 1000, label: 'sachet de 1 kg', price: 1.89 }], keywords: ['haricots'] },
  { id: 'brocolis', name: 'brocolis surgelés', shopName: 'Brocolis surgelés', aisle: 'surgeles', per100: [30, 2.8, 2.6, 0.4], unit: 'g', packs: [{ size: 1000, label: 'sachet de 1 kg', price: 1.99 }], keywords: ['brocoli'] },
  { id: 'epinards', name: 'épinards hachés surgelés', shopName: 'Épinards hachés surgelés', aisle: 'surgeles', per100: [25, 2.8, 1.5, 0.5], unit: 'g', packs: [{ size: 1000, label: 'sachet de 1 kg', price: 1.79 }], keywords: ['epinard'] },
  { id: 'petits-pois', name: 'petits pois surgelés', shopName: 'Petits pois surgelés', aisle: 'surgeles', per100: [75, 5.5, 9.5, 0.6], unit: 'g', packs: [{ size: 1000, label: 'sachet de 1 kg', price: 1.99 }], keywords: ['petits pois'] },
  { id: 'poelee-wok', name: 'légumes pour wok surgelés', shopName: 'Légumes pour wok surgelés', aisle: 'surgeles', per100: [35, 1.5, 5, 0.3], unit: 'g', packs: [{ size: 1000, label: 'sachet de 1 kg', price: 2.29 }], keywords: ['legumes'] },
  { id: 'poivrons', name: 'poivrons émincés surgelés', shopName: 'Poivrons émincés surgelés', aisle: 'surgeles', per100: [25, 0.9, 4.6, 0.2], unit: 'g', packs: [{ size: 1000, label: 'sachet de 1 kg', price: 2.49 }], keywords: ['poivron'] },

  // ---------- Compléments (déjà chez toi) ----------
  { id: 'gainer', name: 'gainer Whey & Oats', shopName: 'Gainer Whey & Oats vanille', aisle: 'complements', per100: [372, 33, 50, 3.6], unit: 'g', packs: [], stock: true, allergens: ['lactose', 'gluten'], keywords: ['gainer'] },
];

export const INGREDIENTS: Record<string, Ingredient> = Object.fromEntries(LIST.map((i) => [i.id, i]));

export function ingredient(id: string): Ingredient {
  const ing = INGREDIENTS[id];
  if (!ing) throw new Error(`Ingrédient inconnu : ${id}`);
  return ing;
}

export const ALL_INGREDIENTS = LIST;
