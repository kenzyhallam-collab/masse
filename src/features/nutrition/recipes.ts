// Banque de recettes halal (pas de porc ni dérivés, pas d'alcool même en cuisson, viandes halal).
// Quantités pour le nombre de portions indiqué (« servings »), portion « standard ».
// Pour les ingrédients à la pièce (œufs, oignons, bananes…), la quantité est un nombre de pièces ;
// sinon ce sont des grammes (ou des ml pour les liquides). Une quantité en texte = épice ou « un peu ».
// Les kcal et protéines sont CALCULÉES à partir des ingrédients (voir nutrition.ts).

export type Category = 'plat' | 'dessert' | 'collation';
export type Cuisine =
  | 'maghrebine'
  | 'francaise'
  | 'italienne'
  | 'mexicaine'
  | 'asiatique'
  | 'indienne'
  | 'espagnole'
  | 'americaine';
export type MainProtein = 'poulet' | 'boeuf' | 'dinde' | 'thon' | 'oeufs' | 'vegetarien' | 'laitier';
export type Equipment = 'four' | 'microondes' | 'mixeur' | 'plaques';

export type RecipeIngredient = [id: string, qty: number | string, note?: string];

export interface Recipe {
  id: string;
  name: string;
  category: Category;
  cuisine: Cuisine;
  protein: MainProtein;
  servings: number;
  /** à préparer pendant le batch du dimanche */
  batch: boolean;
  prepMin: number;
  cookMin: number;
  /** cuisson surtout sans surveillance (four, mijotage) : on peut faire autre chose pendant */
  passive: boolean;
  /** conservation au frigo une fois cuit (jours) */
  fridgeDays: number;
  /** conservation au congélateur (mois) ; 0 = ne se congèle pas */
  freezerMonths: number;
  /** se mange froid (pratique au travail sans micro-ondes) */
  cold?: boolean;
  equipment?: Equipment[];
  /** un de tes desserts préférés */
  favorite?: boolean;
  /** taille de portion par paliers (ex. 0,5 = un burrito de plus ou de moins) */
  portionStep?: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  tip?: string;
}

const RIZ = 'Cuis le riz : rince-le, puis verse-le dans 2 fois son volume d’eau salée bouillante, couvre et laisse 12 min à feu doux.';

export const RECIPES: Recipe[] = [
  // =====================================================================
  // PLATS POUR LE BATCH DU DIMANCHE
  // =====================================================================
  {
    id: 'couscous-poulet',
    name: 'Couscous au poulet et pois chiches',
    category: 'plat', cuisine: 'maghrebine', protein: 'poulet', servings: 4, batch: true,
    prepMin: 15, cookMin: 45, passive: true, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['poulet-cuisse', 500], ['semoule', 320], ['pois-chiches', 265], ['carotte', 3], ['courgette', 2],
      ['oignon', 1.5], ['concentre-tomate', 30], ['huile', 30], ['bouillon', 1], ['ail', 2],
      ['ras-el-hanout', '2 c. à café'],
    ],
    steps: [
      'Coupe le poulet en gros morceaux, l’oignon en lamelles, les carottes en tronçons et les courgettes en gros cubes.',
      'Dans une grande cocotte, fais dorer le poulet et l’oignon 5 min dans 2 c. à soupe d’huile avec le ras el hanout et l’ail écrasé.',
      'Ajoute le concentré de tomate, les carottes, le cube de bouillon et couvre d’eau à hauteur. Couvre et laisse mijoter 25 min.',
      'Ajoute les courgettes et les pois chiches égouttés, puis cuis encore 15 min.',
      'Semoule : verse le même volume d’eau bouillante salée et 1 c. à soupe d’huile dessus, couvre 5 min puis égraine à la fourchette.',
      'Dans chaque boîte : la semoule d’un côté, le poulet et les légumes de l’autre, avec un peu de bouillon.',
    ],
    tip: 'Au réchauffage, ajoute 1 c. à soupe d’eau sur la semoule.',
  },
  {
    id: 'kefta-tomate-riz',
    name: 'Boulettes de bœuf (kefta) à la tomate et riz',
    category: 'plat', cuisine: 'maghrebine', protein: 'boeuf', servings: 4, batch: true,
    prepMin: 20, cookMin: 30, passive: false, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['boeuf-hache', 500], ['riz', 320], ['tomates-concassees', 800], ['oignon', 1.5], ['oeuf', 1],
      ['huile', 30], ['ail', 2], ['cumin', '2 c. à café'], ['paprika', '1 c. à café'],
    ],
    steps: [
      'Hache finement 1 oignon. Mélange-le avec le bœuf haché, l’œuf, le cumin, la moitié du paprika, du sel et du poivre.',
      'Forme des boulettes de la taille d’une noix (une vingtaine).',
      'Fais-les dorer 5 min dans l’huile dans une grande sauteuse, puis retire-les.',
      'Dans la même sauteuse, fais revenir le reste de l’oignon et l’ail 2 min, ajoute les tomates, le reste du paprika et un fond d’eau. Remets les boulettes et laisse mijoter 20 min.',
      RIZ,
    ],
  },
  {
    id: 'loubia-boeuf',
    name: 'Loubia : haricots blancs au bœuf haché',
    category: 'plat', cuisine: 'maghrebine', protein: 'boeuf', servings: 4, batch: true,
    prepMin: 10, cookMin: 30, passive: true, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['haricots-blancs', 530], ['boeuf-hache', 300], ['tomates-concassees', 400], ['concentre-tomate', 30],
      ['oignon', 1], ['huile', 30], ['riz', 280], ['bouillon', 1], ['ail', 3],
      ['cumin', '2 c. à café'], ['paprika', '1 c. à café'],
    ],
    steps: [
      'Fais revenir l’oignon émincé et le bœuf haché 5 min dans l’huile, en émiettant la viande.',
      'Ajoute l’ail écrasé, le cumin, le paprika et le concentré de tomate, mélange 1 min.',
      'Ajoute les tomates, le cube de bouillon et un verre d’eau. Laisse mijoter 15 min.',
      'Ajoute les haricots blancs égouttés et rincés, puis cuis encore 10 min à feu doux.',
      RIZ,
    ],
  },
  {
    id: 'lentilles-boeuf-riz',
    name: 'Lentilles au bœuf, cumin et riz',
    category: 'plat', cuisine: 'francaise', protein: 'boeuf', servings: 4, batch: true,
    prepMin: 10, cookMin: 35, passive: true, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['lentilles-vertes', 300], ['boeuf-hache', 300], ['carotte', 2], ['oignon', 1.5],
      ['tomates-concassees', 400], ['huile', 30], ['riz', 160], ['bouillon', 1], ['ail', 2],
      ['cumin', '2 c. à café'],
    ],
    steps: [
      'Rince les lentilles. Coupe les carottes en rondelles et l’oignon en petits morceaux.',
      'Dans une grande casserole, fais revenir l’oignon et le bœuf haché 5 min dans l’huile.',
      'Ajoute l’ail, le cumin, les carottes, les lentilles, les tomates, le cube et 2 fois le volume des lentilles en eau.',
      'Laisse cuire à petit feu 30 à 35 min, jusqu’à ce que les lentilles soient tendres (rajoute de l’eau si besoin).',
      RIZ,
    ],
  },
  {
    id: 'riz-pilaf-poulet',
    name: 'Riz pilaf au poulet, petits pois et épices',
    category: 'plat', cuisine: 'indienne', protein: 'poulet', servings: 4, batch: true,
    prepMin: 10, cookMin: 25, passive: true, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['poulet-cuisse', 500], ['riz', 320], ['petits-pois', 300], ['oignon', 1.5], ['huile', 30],
      ['bouillon', 1], ['ail', 2], ['curry', '1 c. à soupe'], ['curcuma', '1 c. à café'], ['cannelle', '1 pincée'],
    ],
    steps: [
      'Coupe le poulet en morceaux et émince l’oignon.',
      'Dans une cocotte, fais dorer le poulet et l’oignon 5 min dans l’huile avec le curry, le curcuma, la cannelle et l’ail.',
      'Ajoute le riz rincé et mélange 1 min pour qu’il s’enrobe d’huile.',
      'Verse 2 fois le volume du riz en eau chaude avec le cube de bouillon, couvre et cuis 15 min à feu doux.',
      'Ajoute les petits pois, mélange, couvre et laisse 5 min hors du feu.',
    ],
  },
  {
    id: 'bolognaise',
    name: 'Pâtes bolognaise au bœuf 5 %',
    category: 'plat', cuisine: 'italienne', protein: 'boeuf', servings: 4, batch: true,
    prepMin: 10, cookMin: 35, passive: true, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['pates', 400], ['boeuf-hache', 400], ['tomates-concassees', 800], ['oignon', 1.5], ['carotte', 1.5],
      ['concentre-tomate', 30], ['huile', 20], ['emmental', 60], ['sucre', 5], ['ail', 2],
      ['herbes-provence', '2 c. à café'],
    ],
    steps: [
      'Hache l’oignon, l’ail et la carotte en tout petits morceaux.',
      'Fais-les revenir 5 min dans l’huile, ajoute le bœuf haché et fais-le dorer en l’émiettant.',
      'Ajoute le concentré, les tomates, les herbes, la pincée de sucre, sel et poivre. Laisse mijoter 30 min à couvert, à feu doux.',
      'Cuis les pâtes 2 min de moins que le temps indiqué (elles finiront de cuire au réchauffage), puis égoutte.',
      'Mélange pâtes et sauce, répartis dans les boîtes et parsème d’emmental.',
    ],
  },
  {
    id: 'lasagnes-boeuf',
    name: 'Lasagnes au bœuf',
    category: 'plat', cuisine: 'italienne', protein: 'boeuf', servings: 4, batch: true,
    prepMin: 25, cookMin: 40, passive: true, fridgeDays: 3, freezerMonths: 3, equipment: ['four', 'plaques'],
    ingredients: [
      ['lasagnes', 250], ['boeuf-hache', 400], ['tomates-concassees', 800], ['oignon', 1.5], ['lait', 600],
      ['farine', 50], ['beurre', 40], ['emmental', 100], ['huile', 15], ['ail', 2],
      ['herbes-provence', '2 c. à café'], ['muscade', '1 pincée'],
    ],
    steps: [
      'Sauce : fais revenir l’oignon haché et l’ail dans l’huile, ajoute le bœuf, puis les tomates et les herbes. Laisse mijoter 15 min.',
      'Béchamel : fais fondre le beurre dans une casserole, ajoute la farine et mélange 1 min. Verse le lait petit à petit en fouettant, jusqu’à ce que ça épaississe (5 min). Sel, poivre, muscade.',
      'Préchauffe le four à 180 °C.',
      'Dans un grand plat : un peu de sauce, une couche de feuilles, de la sauce, de la béchamel… et recommence. Termine par la béchamel et l’emmental.',
      'Enfourne 35 à 40 min, jusqu’à ce que le dessus soit doré.',
      'Laisse tiédir 15 min avant de couper les parts et de les mettre en boîtes.',
    ],
  },
  {
    id: 'gratin-pates-poulet-brocolis',
    name: 'Gratin de pâtes, poulet et brocolis',
    category: 'plat', cuisine: 'francaise', protein: 'poulet', servings: 4, batch: true,
    prepMin: 15, cookMin: 30, passive: false, fridgeDays: 3, freezerMonths: 2, equipment: ['four', 'plaques'],
    ingredients: [
      ['pates', 360], ['poulet-filet', 400], ['brocolis', 500], ['creme', 200], ['lait', 200],
      ['emmental', 80], ['huile', 10], ['ail', 2], ['muscade', '1 pincée'],
    ],
    steps: [
      'Préchauffe le four à 200 °C. Cuis les pâtes 3 min de moins que le temps indiqué et ajoute les brocolis dans la même eau les 5 dernières minutes. Égoutte.',
      'Coupe le poulet en dés et fais-le dorer 6-7 min dans l’huile avec l’ail.',
      'Mélange la crème, le lait, la muscade, du sel et du poivre.',
      'Dans un plat : pâtes, brocolis, poulet, sauce, puis l’emmental par-dessus.',
      'Enfourne 20 min.',
    ],
  },
  {
    id: 'pates-thon-tomate',
    name: 'Pâtes au thon et à la tomate',
    category: 'plat', cuisine: 'italienne', protein: 'thon', servings: 4, batch: true,
    prepMin: 5, cookMin: 25, passive: false, fridgeDays: 2, freezerMonths: 2, equipment: ['plaques'],
    ingredients: [
      ['pates', 400], ['thon', 300], ['tomates-concassees', 800], ['oignon', 1], ['concentre-tomate', 20],
      ['huile', 30], ['ail', 2], ['herbes-provence', '2 c. à café'],
    ],
    steps: [
      'Fais revenir l’oignon émincé et l’ail 3 min dans l’huile.',
      'Ajoute le concentré, les tomates et les herbes, sale, poivre et laisse mijoter 15 min.',
      'Ajoute le thon égoutté et émietté, chauffe encore 3 min.',
      'Cuis les pâtes 2 min de moins que le temps indiqué, égoutte et mélange avec la sauce.',
    ],
  },
  {
    id: 'onepot-poulet-epinards',
    name: 'One-pot pâtes poulet, crème et épinards',
    category: 'plat', cuisine: 'italienne', protein: 'poulet', servings: 4, batch: true,
    prepMin: 10, cookMin: 20, passive: false, fridgeDays: 3, freezerMonths: 2, equipment: ['plaques'],
    ingredients: [
      ['pates', 360], ['poulet-filet', 400], ['epinards', 400], ['creme', 200], ['emmental', 60],
      ['oignon', 1], ['huile', 15], ['bouillon', 1], ['ail', 2],
    ],
    steps: [
      'Coupe le poulet en dés et émince l’oignon.',
      'Dans une grande sauteuse, fais dorer le poulet et l’oignon 5 min dans l’huile avec l’ail.',
      'Ajoute les pâtes, les épinards encore surgelés, le cube de bouillon et de l’eau juste à hauteur.',
      'Cuis 12 à 15 min à feu moyen en remuant souvent, jusqu’à ce que les pâtes soient cuites et l’eau presque absorbée.',
      'Hors du feu, ajoute la crème et l’emmental, mélange.',
    ],
  },
  {
    id: 'chili-con-carne',
    name: 'Chili con carne et riz',
    category: 'plat', cuisine: 'mexicaine', protein: 'boeuf', servings: 4, batch: true,
    prepMin: 10, cookMin: 35, passive: true, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['boeuf-hache', 400], ['haricots-rouges', 500], ['tomates-concassees', 800], ['mais', 140], ['poivrons', 200],
      ['oignon', 1.5], ['riz', 280], ['huile', 20], ['ail', 2], ['cumin', '2 c. à café'],
      ['paprika', '2 c. à café'], ['piment', '1 pincée (si tu aimes)'],
    ],
    steps: [
      'Fais revenir l’oignon et les poivrons 5 min dans l’huile, puis ajoute le bœuf et fais-le dorer en l’émiettant.',
      'Ajoute l’ail, le cumin, le paprika (et le piment si tu aimes), mélange 1 min.',
      'Ajoute les tomates et un verre d’eau, laisse mijoter 20 min.',
      'Ajoute les haricots rouges rincés et le maïs, cuis encore 10 min.',
      RIZ,
    ],
  },
  {
    id: 'burritos-poulet',
    name: 'Burritos poulet, riz et haricots (à congeler)',
    category: 'plat', cuisine: 'mexicaine', protein: 'poulet', servings: 4, batch: true, portionStep: 0.5,
    prepMin: 20, cookMin: 20, passive: false, fridgeDays: 3, freezerMonths: 2, equipment: ['plaques'],
    ingredients: [
      ['tortilla', 8], ['poulet-filet', 400], ['riz', 160], ['haricots-rouges', 250], ['mais', 140],
      ['emmental', 80], ['poivrons', 150], ['huile', 15], ['cumin', '1 c. à café'], ['paprika', '2 c. à café'],
    ],
    steps: [
      RIZ,
      'Coupe le poulet en lamelles et fais-le dorer 6-7 min dans l’huile avec les poivrons, le cumin et le paprika.',
      'Ajoute les haricots rouges rincés et le maïs, chauffe 2 min, puis mélange avec le riz.',
      'Garnis chaque tortilla au centre, ajoute de l’emmental, replie les côtés puis roule bien serré (2 burritos par portion).',
      'Emballe chaque burrito dans du film alimentaire ou du papier cuisson avant de le ranger.',
    ],
    tip: 'Réchauffage : enlève le film, enroule le burrito dans un essuie-tout humide, 2 min au micro-ondes de chaque côté (jamais de papier alu au micro-ondes).',
  },
  {
    id: 'curry-coco-poulet',
    name: 'Poulet curry coco et riz',
    category: 'plat', cuisine: 'indienne', protein: 'poulet', servings: 4, batch: true,
    prepMin: 10, cookMin: 30, passive: true, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['poulet-filet', 500], ['lait-coco', 400], ['tomates-concassees', 400], ['oignon', 1.5], ['riz', 300],
      ['huile', 10], ['ail', 2], ['curry', '2 c. à soupe'], ['gingembre', '1 c. à café'],
    ],
    steps: [
      'Coupe le poulet en morceaux et émince l’oignon.',
      'Fais revenir l’oignon 3 min dans l’huile, ajoute le poulet, le curry, le gingembre et l’ail, et fais dorer 5 min.',
      'Ajoute les tomates et le lait de coco, sale, puis laisse mijoter 20 min à feu doux.',
      RIZ,
    ],
  },
  {
    id: 'riz-cantonais-poulet',
    name: 'Riz cantonais au poulet et œufs (sans jambon)',
    category: 'plat', cuisine: 'asiatique', protein: 'poulet', servings: 4, batch: true,
    prepMin: 10, cookMin: 25, passive: false, fridgeDays: 3, freezerMonths: 2, equipment: ['plaques'],
    ingredients: [
      ['riz', 320], ['poulet-filet', 300], ['oeuf', 4], ['petits-pois', 200], ['oignon', 1],
      ['huile', 30], ['sauce-soja', 30],
    ],
    steps: [
      `${RIZ} Étale-le ensuite dans un plat pour qu’il refroidisse vite.`,
      'Bats les œufs et fais une omelette fine dans un peu d’huile. Coupe-la en lanières.',
      'Fais dorer le poulet en petits dés et l’oignon émincé 6 min dans le reste d’huile, puis ajoute les petits pois 3 min.',
      'Ajoute le riz et la sauce soja, mélange 3 min à feu vif, puis ajoute l’omelette.',
    ],
    tip: 'Refroidis le riz vite et mets-le au frigo dans l’heure : il se garde alors 3 jours.',
  },
  {
    id: 'nouilles-sautees-poulet',
    name: 'Nouilles sautées au poulet et légumes',
    category: 'plat', cuisine: 'asiatique', protein: 'poulet', servings: 4, batch: true,
    prepMin: 10, cookMin: 20, passive: false, fridgeDays: 3, freezerMonths: 2, equipment: ['plaques'],
    ingredients: [
      ['pates', 360, 'spaghetti'], ['poulet-filet', 400], ['poelee-wok', 500], ['sauce-soja', 50], ['miel', 20],
      ['huile', 30], ['ail', 2], ['gingembre', '1 c. à café'],
    ],
    steps: [
      'Cuis les spaghetti 2 min de moins que le temps indiqué, égoutte et mélange avec 1 c. à soupe d’huile.',
      'Mélange la sauce soja, le miel, l’ail écrasé et le gingembre.',
      'Dans une grande poêle bien chaude, fais dorer le poulet en lamelles 5 min dans l’huile, puis ajoute les légumes surgelés 6-7 min.',
      'Ajoute les pâtes et la sauce, mélange 2 min à feu vif.',
    ],
  },
  {
    id: 'poulet-teriyaki',
    name: 'Poulet teriyaki maison (sans alcool) et riz',
    category: 'plat', cuisine: 'asiatique', protein: 'poulet', servings: 4, batch: true,
    prepMin: 10, cookMin: 25, passive: false, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['poulet-cuisse', 600], ['riz', 300], ['sauce-soja', 60], ['miel', 40], ['haricots-verts', 400],
      ['huile', 15], ['ail', 2], ['gingembre', '1 c. à café'],
    ],
    steps: [
      'Sauce teriyaki maison : mélange la sauce soja, le miel, l’ail écrasé, le gingembre et 3 c. à soupe d’eau. Pas de mirin : il contient de l’alcool, le miel le remplace.',
      `${RIZ} Cuis les haricots verts 10 min dans l’eau bouillante salée.`,
      'Coupe le poulet en morceaux et fais-le dorer 8 min dans l’huile.',
      'Verse la sauce et laisse réduire 3-4 min, jusqu’à ce qu’elle nappe le poulet.',
    ],
  },
  {
    id: 'dal-lentilles-corail',
    name: 'Dal de lentilles corail et pois chiches, riz',
    category: 'plat', cuisine: 'indienne', protein: 'vegetarien', servings: 4, batch: true,
    prepMin: 10, cookMin: 30, passive: true, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['lentilles-corail', 250], ['pois-chiches', 265], ['lait-coco', 200], ['tomates-concassees', 400],
      ['oignon', 1.5], ['riz', 240], ['huile', 15], ['ail', 2], ['curry', '1 c. à soupe'],
      ['curcuma', '1 c. à café'], ['cumin', '1 c. à café'], ['gingembre', '1 c. à café'],
    ],
    steps: [
      'Fais revenir l’oignon émincé 3 min dans l’huile avec les épices et l’ail.',
      'Ajoute les lentilles corail rincées, les tomates et 2 fois leur volume d’eau. Cuis 20 min en remuant de temps en temps.',
      'Ajoute les pois chiches égouttés et le lait de coco, cuis encore 5 min. Sale.',
      RIZ,
    ],
  },
  {
    id: 'tikka-masala',
    name: 'Poulet tikka masala et riz',
    category: 'plat', cuisine: 'indienne', protein: 'poulet', servings: 4, batch: true,
    prepMin: 20, cookMin: 30, passive: false, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['poulet-filet', 500], ['skyr', 150], ['tomates-concassees', 400], ['creme', 100], ['oignon', 1.5],
      ['riz', 300], ['huile', 20], ['ail', 2], ['curry', '1 c. à soupe'], ['paprika', '2 c. à café'],
      ['cumin', '1 c. à café'], ['gingembre', '1 c. à café'],
    ],
    steps: [
      'Marinade : mélange le poulet en morceaux avec le skyr, la moitié des épices et du sel. Laisse 15 min (ou plus au frigo).',
      'Fais dorer le poulet égoutté 6 min dans l’huile, puis réserve.',
      'Dans la même poêle, fais revenir l’oignon avec le reste des épices et l’ail, ajoute les tomates et laisse mijoter 10 min.',
      'Ajoute le poulet et la crème, mijote encore 10 min.',
      RIZ,
    ],
  },
  {
    id: 'hachis-parmentier',
    name: 'Hachis parmentier',
    category: 'plat', cuisine: 'francaise', protein: 'boeuf', servings: 4, batch: true,
    prepMin: 20, cookMin: 45, passive: false, fridgeDays: 3, freezerMonths: 2, equipment: ['four', 'plaques'],
    ingredients: [
      ['pomme-de-terre', 1200], ['boeuf-hache', 500], ['oignon', 1.5], ['lait', 150], ['beurre', 30],
      ['emmental', 80], ['concentre-tomate', 30], ['huile', 10], ['muscade', '1 pincée'],
      ['herbes-provence', '1 c. à café'],
    ],
    steps: [
      'Épluche les pommes de terre, coupe-les en morceaux et cuis-les 20 min dans l’eau bouillante salée.',
      'Pendant ce temps, fais revenir l’oignon haché dans l’huile, ajoute le bœuf, le concentré et les herbes. Cuis 8 min.',
      'Écrase les pommes de terre avec le lait chaud, le beurre, du sel, du poivre et la muscade.',
      'Préchauffe le four à 200 °C. Dans un plat : la viande, puis la purée, puis l’emmental.',
      'Enfourne 20 min, jusqu’à ce que ce soit doré.',
    ],
  },
  {
    id: 'poulet-basquaise',
    name: 'Poulet basquaise et riz (sans chorizo)',
    category: 'plat', cuisine: 'francaise', protein: 'poulet', servings: 4, batch: true,
    prepMin: 10, cookMin: 40, passive: true, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['poulet-cuisse', 600], ['poivrons', 400], ['tomates-concassees', 800], ['oignon', 1.5], ['riz', 300],
      ['huile', 20], ['ail', 3], ['paprika', '2 c. à café'], ['herbes-provence', '1 c. à café'],
    ],
    steps: [
      'Fais dorer le poulet en morceaux 6 min dans l’huile, puis réserve.',
      'Fais revenir l’oignon et les poivrons 5 min, ajoute l’ail et le paprika.',
      'Ajoute les tomates, les herbes et le poulet. Couvre et laisse mijoter 30 min (pas de vin blanc).',
      RIZ,
    ],
  },
  {
    id: 'dinde-creme-riz',
    name: 'Émincé de dinde à la crème, riz et haricots verts',
    category: 'plat', cuisine: 'francaise', protein: 'dinde', servings: 4, batch: true,
    prepMin: 10, cookMin: 20, passive: false, fridgeDays: 3, freezerMonths: 2, equipment: ['plaques'],
    ingredients: [
      ['dinde', 500], ['creme', 200], ['oignon', 1.5], ['riz', 300], ['haricots-verts', 400],
      ['huile', 15], ['bouillon', 1], ['paprika', '1 c. à café'],
    ],
    steps: [
      `${RIZ} Cuis les haricots verts 10 min dans l’eau bouillante salée.`,
      'Coupe la dinde en lamelles et fais-la dorer 5 min dans l’huile avec l’oignon émincé.',
      'Ajoute le paprika, le cube émietté et un demi-verre d’eau, puis la crème. Laisse épaissir 5 min à feu doux.',
    ],
  },
  {
    id: 'paella-poulet',
    name: 'Riz façon paella au poulet (sans porc ni fruits de mer)',
    category: 'plat', cuisine: 'espagnole', protein: 'poulet', servings: 4, batch: true,
    prepMin: 10, cookMin: 30, passive: true, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['poulet-cuisse', 500], ['riz', 320], ['petits-pois', 200], ['poivrons', 200], ['tomates-concassees', 400],
      ['oignon', 1], ['huile', 30], ['bouillon', 1], ['ail', 2], ['curcuma', '1 c. à café'], ['paprika', '2 c. à café'],
    ],
    steps: [
      'Dans une grande sauteuse, fais dorer le poulet en morceaux 6 min dans l’huile, ajoute l’oignon, les poivrons et l’ail 3 min.',
      'Ajoute le riz, le curcuma et le paprika, mélange 1 min.',
      'Ajoute les tomates, le cube et 2 fois le volume du riz en eau chaude. Couvre et cuis 18 min à feu doux sans trop remuer.',
      'Ajoute les petits pois, couvre et laisse 5 min hors du feu.',
    ],
  },
  {
    id: 'cuisses-four-pdt',
    name: 'Poulet au four, pommes de terre et carottes',
    category: 'plat', cuisine: 'francaise', protein: 'poulet', servings: 4, batch: true,
    prepMin: 15, cookMin: 45, passive: true, fridgeDays: 3, freezerMonths: 0, equipment: ['four'],
    ingredients: [
      ['poulet-cuisse', 600], ['pomme-de-terre', 1000], ['carotte', 4], ['oignon', 1.5], ['huile', 40],
      ['ail', 3], ['paprika', '2 c. à café'], ['herbes-provence', '2 c. à café'],
    ],
    steps: [
      'Préchauffe le four à 200 °C.',
      'Coupe les pommes de terre en quartiers, les carottes en tronçons et l’oignon en quartiers.',
      'Dans un grand plat, mélange légumes, poulet, huile, paprika, herbes, ail, sel et poivre.',
      'Enfourne 45 min en remuant à mi-cuisson.',
    ],
    tip: 'Ne se congèle pas bien (les pommes de terre deviennent farineuses) : à manger dans les 3 jours.',
  },
  {
    id: 'bowl-boeuf-haricots',
    name: 'Bowl riz, bœuf haché et haricots verts',
    category: 'plat', cuisine: 'francaise', protein: 'boeuf', servings: 4, batch: true,
    prepMin: 5, cookMin: 20, passive: false, fridgeDays: 3, freezerMonths: 3, equipment: ['plaques'],
    ingredients: [
      ['boeuf-hache', 500], ['riz', 320], ['haricots-verts', 500], ['oignon', 1], ['huile', 20],
      ['sauce-soja', 30], ['paprika', '1 c. à café'],
    ],
    steps: [
      `${RIZ} Cuis les haricots verts 10 min dans l’eau bouillante salée.`,
      'Fais revenir l’oignon émincé 3 min dans l’huile, ajoute le bœuf et fais-le dorer en l’émiettant.',
      'Ajoute le paprika et la sauce soja, mélange 1 min.',
      'Répartis riz, haricots et bœuf dans les boîtes.',
    ],
  },
  {
    id: 'tortilla-espagnole',
    name: 'Tortilla de pommes de terre (se mange froide)',
    category: 'plat', cuisine: 'espagnole', protein: 'oeufs', servings: 3, batch: true,
    prepMin: 10, cookMin: 35, passive: false, fridgeDays: 3, freezerMonths: 0, cold: true, equipment: ['plaques'],
    ingredients: [['pomme-de-terre', 800], ['oeuf', 8], ['oignon', 1.5], ['huile', 40]],
    steps: [
      'Coupe les pommes de terre en fines rondelles et l’oignon en lamelles.',
      'Cuis-les 20 min à feu doux dans l’huile, à couvert, en remuant : elles doivent être tendres, pas grillées.',
      'Bats les œufs avec sel et poivre, ajoute les pommes de terre et l’oignon.',
      'Verse dans la poêle, cuis 8 min à feu doux à couvert, retourne avec une assiette et cuis encore 4 min.',
      'Laisse refroidir, puis coupe en parts.',
    ],
  },
  {
    id: 'quiche-thon',
    name: 'Quiche sans pâte au thon et maïs',
    category: 'plat', cuisine: 'francaise', protein: 'thon', servings: 4, batch: true,
    prepMin: 10, cookMin: 40, passive: true, fridgeDays: 2, freezerMonths: 2, cold: true, equipment: ['four'],
    ingredients: [
      ['oeuf', 6], ['lait', 400], ['farine', 80], ['thon', 200], ['emmental', 100], ['oignon', 1],
      ['mais', 140], ['huile', 10], ['muscade', '1 pincée'],
    ],
    steps: [
      'Préchauffe le four à 180 °C et huile un plat.',
      'Bats les œufs avec la farine, puis ajoute le lait petit à petit pour éviter les grumeaux. Sel, poivre, muscade.',
      'Ajoute le thon émietté, le maïs, l’oignon émincé et l’emmental.',
      'Verse dans le plat et enfourne 35 à 40 min, jusqu’à ce que ce soit doré et pris.',
      'Laisse refroidir avant de couper les parts.',
    ],
  },
  {
    id: 'salade-pates-poulet',
    name: 'Salade de pâtes au poulet et maïs (froide)',
    category: 'plat', cuisine: 'francaise', protein: 'poulet', servings: 4, batch: true,
    prepMin: 15, cookMin: 15, passive: false, fridgeDays: 3, freezerMonths: 0, cold: true, equipment: ['plaques'],
    ingredients: [
      ['pates', 320], ['poulet-filet', 400], ['mais', 285], ['poivrons', 150], ['emmental', 60],
      ['fromage-blanc', 150], ['huile', 30], ['citron', 0.5], ['paprika', '1 c. à café'],
    ],
    steps: [
      'Cuis les pâtes, égoutte-les et passe-les sous l’eau froide.',
      'Fais dorer le poulet en dés avec les poivrons et le paprika dans 1 c. à soupe d’huile, 8 min. Laisse refroidir.',
      'Sauce : fromage blanc, le reste de l’huile, le jus de citron, sel et poivre.',
      'Mélange tout avec le maïs égoutté et l’emmental.',
    ],
    tip: 'Se mange froide : parfait si tu n’as pas de micro-ondes au travail.',
  },
  {
    id: 'salade-riz-thon',
    name: 'Salade de riz au thon, maïs et œufs (froide)',
    category: 'plat', cuisine: 'francaise', protein: 'thon', servings: 4, batch: true,
    prepMin: 15, cookMin: 15, passive: false, fridgeDays: 2, freezerMonths: 0, cold: true, equipment: ['plaques'],
    ingredients: [['riz', 280], ['thon', 200], ['oeuf', 4], ['mais', 285], ['poivrons', 150], ['huile', 40], ['citron', 0.5]],
    steps: [
      `${RIZ} Étale-le ensuite pour qu’il refroidisse vite.`,
      'Cuis les œufs 10 min dans l’eau bouillante (œufs durs), refroidis-les et coupe-les en morceaux.',
      'Poêle les poivrons 5 min dans un peu d’huile.',
      'Mélange le riz, le thon émietté, les œufs, le maïs, les poivrons, le reste d’huile, le jus de citron, sel et poivre.',
    ],
  },

  // =====================================================================
  // PLATS RAPIDES EN SEMAINE (15-20 min)
  // =====================================================================
  {
    id: 'fajitas-poulet',
    name: 'Fajitas poulet-poivrons (15 min)',
    category: 'plat', cuisine: 'mexicaine', protein: 'poulet', servings: 2, batch: false,
    prepMin: 5, cookMin: 10, passive: false, fridgeDays: 2, freezerMonths: 0, equipment: ['plaques'],
    ingredients: [
      ['poulet-filet', 250], ['poivrons', 200], ['oignon', 1], ['tortilla', 4], ['fromage-blanc', 100],
      ['emmental', 40], ['huile', 15], ['cumin', '1 c. à café'], ['paprika', '1 c. à café'],
    ],
    steps: [
      'Coupe le poulet et l’oignon en lamelles.',
      'Fais dorer le poulet, l’oignon et les poivrons 8 min dans l’huile avec les épices.',
      'Chauffe les tortillas 20 secondes au micro-ondes.',
      'Garnis : fromage blanc, poulet aux poivrons, emmental, puis roule.',
    ],
  },
  {
    id: 'pates-oeufs-dinde',
    name: 'Pâtes façon carbonara à la dinde (sans porc, 15 min)',
    category: 'plat', cuisine: 'italienne', protein: 'dinde', servings: 2, batch: false,
    prepMin: 5, cookMin: 12, passive: false, fridgeDays: 1, freezerMonths: 0, equipment: ['plaques'],
    ingredients: [['pates', 200], ['oeuf', 3], ['emmental', 60], ['dinde', 150], ['huile', 10]],
    steps: [
      'Cuis les pâtes.',
      'Pendant ce temps, coupe la dinde en petits dés et fais-la dorer 5 min dans l’huile : elle remplace les lardons.',
      'Bats les œufs avec l’emmental, du sel et beaucoup de poivre.',
      'Égoutte les pâtes en gardant un peu d’eau de cuisson. Hors du feu, mélange avec les œufs, la dinde et 2-3 c. à soupe d’eau de cuisson : la sauce devient crémeuse.',
    ],
  },
  {
    id: 'steak-riz-poelee',
    name: 'Steak haché, riz et poêlée de légumes (15 min)',
    category: 'plat', cuisine: 'francaise', protein: 'boeuf', servings: 2, batch: false,
    prepMin: 2, cookMin: 15, passive: false, fridgeDays: 2, freezerMonths: 0, equipment: ['plaques'],
    ingredients: [['boeuf-hache', 250], ['riz', 160], ['poelee-wok', 300], ['huile', 15], ['sauce-soja', 15]],
    steps: [
      RIZ,
      'Fais sauter les légumes surgelés 8 min dans la moitié de l’huile avec la sauce soja.',
      'Cuis les steaks 2-3 min par face dans le reste d’huile.',
    ],
  },
  {
    id: 'wraps-thon',
    name: 'Wraps thon, maïs et fromage blanc (sans cuisson)',
    category: 'plat', cuisine: 'mexicaine', protein: 'thon', servings: 2, batch: false,
    prepMin: 10, cookMin: 0, passive: false, fridgeDays: 1, freezerMonths: 0, cold: true,
    ingredients: [['tortilla', 4], ['thon', 200], ['mais', 140], ['fromage-blanc', 150], ['emmental', 40], ['citron', 0.25]],
    steps: [
      'Mélange le thon émietté, le maïs, le fromage blanc, un filet de citron, du sel et du poivre.',
      'Étale sur les tortillas, ajoute l’emmental et roule bien serré.',
      'Se garde 1 jour au frigo, emballé dans du film.',
    ],
  },

  // =====================================================================
  // DESSERTS (le jour même)
  // =====================================================================
  {
    id: 'pancakes-gainer',
    name: 'Pancakes au gainer',
    category: 'dessert', cuisine: 'americaine', protein: 'laitier', servings: 1, batch: false, favorite: true,
    prepMin: 5, cookMin: 8, passive: false, fridgeDays: 1, freezerMonths: 1, equipment: ['plaques'],
    ingredients: [
      ['gainer', 40], ['avoine', 40], ['oeuf', 1], ['lait', 80], ['banane', 0.5], ['huile', 5],
      ['levure', '½ c. à café'], ['confiture', 20],
    ],
    steps: [
      'Mixe (ou écrase à la fourchette) le gainer, les flocons, l’œuf, le lait, la banane et la levure.',
      'Chauffe une poêle légèrement huilée à feu moyen.',
      'Verse des petites louches de pâte, cuis 2 min, retourne quand des bulles apparaissent, puis encore 1 min.',
      'Sers avec la confiture.',
    ],
  },
  {
    id: 'tiramisu-skyr-gainer',
    name: 'Tiramisu façon grec au skyr et au gainer',
    category: 'dessert', cuisine: 'italienne', protein: 'laitier', servings: 2, batch: false, favorite: true,
    prepMin: 10, cookMin: 0, passive: false, fridgeDays: 2, freezerMonths: 0,
    ingredients: [
      ['skyr', 300], ['gainer', 40], ['boudoirs', 8], ['miel', 15], ['cacao', 6],
      ['cafe', '1 tasse de café fort, froid'],
    ],
    steps: [
      'Mélange le skyr, le gainer et le miel jusqu’à ce que ce soit bien lisse.',
      'Trempe rapidement les biscuits dans le café froid (1 seconde, sinon ils s’effritent).',
      'Dans 2 verres : biscuits, crème, biscuits, crème.',
      'Saupoudre de cacao et mets au frigo au moins 1 h. Sans alcool : pas d’amaretto ni de marsala.',
    ],
    tip: 'Fais-en 2 : un pour ce soir, un pour demain.',
  },
  {
    id: 'creme-skyr-gainer',
    name: 'Crème skyr + gainer',
    category: 'dessert', cuisine: 'francaise', protein: 'laitier', servings: 1, batch: false, favorite: true,
    prepMin: 2, cookMin: 0, passive: false, fridgeDays: 1, freezerMonths: 0,
    ingredients: [['skyr', 200], ['gainer', 30], ['fruits-rouges', 80], ['miel', 10]],
    steps: [
      'Mélange le skyr et le gainer jusqu’à obtenir une crème lisse.',
      'Ajoute les fruits rouges (directement surgelés, ou 1 min au micro-ondes) et le miel.',
    ],
  },
  {
    id: 'smoothie-banane-avoine',
    name: 'Smoothie banane-avoine',
    category: 'dessert', cuisine: 'americaine', protein: 'laitier', servings: 1, batch: false, favorite: true,
    prepMin: 3, cookMin: 0, passive: false, fridgeDays: 0, freezerMonths: 0, equipment: ['mixeur'],
    ingredients: [['banane', 1], ['avoine', 40], ['lait', 300], ['beurre-cacahuete', 15]],
    steps: [
      'Mets tout dans le mixeur et mixe 1 min.',
      'Bois tout de suite.',
    ],
    tip: 'Astuce prise de masse : ajoute ta dose de gainer du jour dedans. Pas le matin : c’est le lait qui te dérange.',
  },
  {
    id: 'bol-avoine-fruits-rouges',
    name: 'Bol d’avoine chaud aux fruits rouges',
    category: 'dessert', cuisine: 'francaise', protein: 'laitier', servings: 1, batch: false,
    prepMin: 1, cookMin: 3, passive: false, fridgeDays: 0, freezerMonths: 0, equipment: ['microondes'],
    ingredients: [['avoine', 60], ['lait', 200], ['fruits-rouges', 80], ['miel', 15]],
    steps: [
      'Mélange les flocons et le lait dans un grand bol.',
      'Micro-ondes 2 min, remue, puis encore 30 secondes.',
      'Ajoute les fruits rouges et le miel.',
    ],
  },
  {
    id: 'fromage-blanc-confiture',
    name: 'Fromage blanc, confiture et flocons grillés',
    category: 'dessert', cuisine: 'francaise', protein: 'laitier', servings: 1, batch: false,
    prepMin: 2, cookMin: 3, passive: false, fridgeDays: 0, freezerMonths: 0,
    ingredients: [['fromage-blanc', 200], ['confiture', 30], ['avoine', 30]],
    steps: [
      'Fais griller les flocons 2-3 min à sec dans une poêle (facultatif, mais c’est plus croustillant).',
      'Mets le fromage blanc dans un bol, la confiture et les flocons par-dessus.',
    ],
  },
  {
    id: 'crumble-express',
    name: 'Crumble express aux fruits rouges (micro-ondes)',
    category: 'dessert', cuisine: 'francaise', protein: 'laitier', servings: 1, batch: false,
    prepMin: 3, cookMin: 3, passive: false, fridgeDays: 1, freezerMonths: 0, equipment: ['microondes'],
    ingredients: [['fruits-rouges', 150], ['avoine', 40], ['beurre', 15], ['sucre', 10], ['skyr', 100], ['cannelle', '1 pincée']],
    steps: [
      'Mets les fruits rouges dans un bol qui va au micro-ondes.',
      'Mélange du bout des doigts les flocons, le beurre, le sucre et la cannelle, puis émiette sur les fruits.',
      'Micro-ondes 3 min.',
      'Sers tiède avec le skyr.',
    ],
  },
  {
    id: 'mug-cake-gainer',
    name: 'Mug cake au gainer (3 min)',
    category: 'dessert', cuisine: 'americaine', protein: 'laitier', servings: 1, batch: false,
    prepMin: 2, cookMin: 2, passive: false, fridgeDays: 0, freezerMonths: 0, equipment: ['microondes'],
    ingredients: [['gainer', 30], ['avoine', 20], ['oeuf', 1], ['lait', 30], ['cacao', 5], ['beurre-cacahuete', 10], ['levure', '½ c. à café']],
    steps: [
      'Dans un grand mug, mélange à la fourchette le gainer, les flocons, le cacao et la levure.',
      'Ajoute l’œuf et le lait, mélange bien.',
      'Micro-ondes 1 min 30 : le gâteau monte.',
      'Ajoute le beurre de cacahuète sur le dessus.',
    ],
  },
  {
    id: 'banana-split-skyr',
    name: 'Banana split au skyr et beurre de cacahuète',
    category: 'dessert', cuisine: 'americaine', protein: 'laitier', servings: 1, batch: false,
    prepMin: 3, cookMin: 0, passive: false, fridgeDays: 0, freezerMonths: 0,
    ingredients: [['banane', 1], ['skyr', 150], ['beurre-cacahuete', 20], ['miel', 10], ['cacao', 3]],
    steps: [
      'Coupe la banane en deux dans la longueur.',
      'Mets le skyr au milieu, puis le beurre de cacahuète, le miel et un peu de cacao.',
    ],
  },
  {
    id: 'riz-au-lait',
    name: 'Riz au lait vanillé (micro-ondes)',
    category: 'dessert', cuisine: 'francaise', protein: 'laitier', servings: 2, batch: false,
    prepMin: 2, cookMin: 25, passive: true, fridgeDays: 3, freezerMonths: 0, equipment: ['microondes'],
    ingredients: [['riz', 60], ['lait', 500], ['sucre', 30], ['sucre-vanille', 1], ['cannelle', '1 pincée']],
    steps: [
      'Dans un grand bol qui va au micro-ondes, mélange le riz, le lait, le sucre et le sucre vanillé.',
      'Chauffe 5 min à puissance max, remue, puis 4 fois 4 min à puissance moyenne en remuant entre chaque fois.',
      'Laisse épaissir 10 min et saupoudre de cannelle. Se garde 3 jours au frigo.',
    ],
  },
  {
    id: 'pain-perdu',
    name: 'Pain perdu au gainer',
    category: 'dessert', cuisine: 'francaise', protein: 'laitier', servings: 1, batch: false,
    prepMin: 3, cookMin: 5, passive: false, fridgeDays: 0, freezerMonths: 0, equipment: ['plaques'],
    ingredients: [['pain-de-mie', 3], ['oeuf', 1], ['lait', 80], ['gainer', 20], ['beurre', 10], ['cannelle', '1 pincée']],
    steps: [
      'Bats l’œuf avec le lait, le gainer et la cannelle.',
      'Trempe les tranches de pain des deux côtés.',
      'Fais-les dorer 2 min par face dans le beurre, à feu moyen.',
    ],
  },
  {
    id: 'glace-express',
    name: 'Glace express fruits rouges et skyr',
    category: 'dessert', cuisine: 'francaise', protein: 'laitier', servings: 1, batch: false,
    prepMin: 3, cookMin: 0, passive: false, fridgeDays: 0, freezerMonths: 0, equipment: ['mixeur'],
    ingredients: [['fruits-rouges', 200], ['skyr', 150], ['miel', 20]],
    steps: [
      'Mixe les fruits rouges encore congelés avec le skyr et le miel, 1 min, en raclant les bords.',
      'Mange tout de suite : ça a la texture d’une glace.',
    ],
  },
  {
    id: 'verrine-cheesecake',
    name: 'Verrine façon cheesecake',
    category: 'dessert', cuisine: 'americaine', protein: 'laitier', servings: 1, batch: false,
    prepMin: 5, cookMin: 0, passive: false, fridgeDays: 1, freezerMonths: 0,
    ingredients: [['fromage-blanc', 200], ['petits-beurre', 4], ['confiture', 30], ['gainer', 15]],
    steps: [
      'Émiette les petits-beurre au fond d’un verre.',
      'Mélange le fromage blanc avec le gainer et verse sur les biscuits.',
      'Ajoute la confiture sur le dessus.',
    ],
  },

  // =====================================================================
  // COLLATIONS (pour compléter la journée)
  // =====================================================================
  {
    id: 'tartines-cacahuete-banane',
    name: 'Tartines beurre de cacahuète et banane',
    category: 'collation', cuisine: 'americaine', protein: 'vegetarien', servings: 1, batch: false,
    prepMin: 2, cookMin: 0, passive: false, fridgeDays: 0, freezerMonths: 0,
    ingredients: [['pain-de-mie', 2], ['beurre-cacahuete', 20], ['banane', 1]],
    steps: ['Étale le beurre de cacahuète sur le pain (grillé ou non).', 'Ajoute la banane en rondelles.'],
  },
  {
    id: 'oeufs-durs',
    name: 'Œufs durs (2 par collation)',
    category: 'collation', cuisine: 'francaise', protein: 'oeufs', servings: 6, batch: true,
    prepMin: 2, cookMin: 12, passive: true, fridgeDays: 7, freezerMonths: 0, equipment: ['plaques'],
    ingredients: [['oeuf', 12]],
    steps: [
      'Plonge les œufs dans l’eau bouillante pendant 10 min.',
      'Refroidis-les dans de l’eau froide.',
      'Garde-les dans leur coquille au frigo : 7 jours. Mange-en 2 par collation, avec une pincée de sel.',
    ],
  },
  {
    id: 'barres-avoine',
    name: 'Barres d’avoine maison (banane, cacahuète)',
    category: 'collation', cuisine: 'americaine', protein: 'vegetarien', servings: 8, batch: true,
    prepMin: 10, cookMin: 20, passive: true, fridgeDays: 5, freezerMonths: 3, equipment: ['four'],
    ingredients: [['avoine', 250], ['banane', 2], ['beurre-cacahuete', 80], ['miel', 60], ['cacao', 10]],
    steps: [
      'Préchauffe le four à 180 °C.',
      'Écrase les bananes, mélange avec le beurre de cacahuète, le miel et le cacao, puis ajoute les flocons.',
      'Étale dans un plat couvert de papier cuisson (1,5 cm d’épaisseur) et tasse bien.',
      'Enfourne 20 min, laisse refroidir complètement avant de couper 8 barres. Elles se gardent 5 jours dans une boîte.',
    ],
  },
];

export const RECIPES_BY_ID: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

export function recipe(id: string): Recipe {
  const r = RECIPES_BY_ID[id];
  if (!r) throw new Error(`Recette inconnue : ${id}`);
  return r;
}

export const CUISINE_LABEL: Record<Cuisine, string> = {
  maghrebine: 'Maghrébine',
  francaise: 'Française',
  italienne: 'Italienne',
  mexicaine: 'Mexicaine',
  asiatique: 'Asiatique',
  indienne: 'Indienne',
  espagnole: 'Espagnole',
  americaine: 'Américaine',
};

export const CATEGORY_LABEL: Record<Category, string> = {
  plat: 'Plats',
  dessert: 'Desserts',
  collation: 'Collations',
};
