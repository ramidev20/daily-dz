import type { Category, IconName, Product } from './types';

/**
 * Demo catalogue. Nutrition = typical per-100 g reference values.
 * PRICES ARE FICTIONAL PLACEHOLDERS: the app shows a "demo" badge until a live API is set.
 */
const p = (
  id: string, cat: Category, icon: IconName, nameFr: string, nameAr: string,
  unit: Product['unit'], step: number, gramsPerUnit: number,
  m: [kcal: number, protein: number, carbs: number, fat: number],
  souk: number | null, supermarket: number | null, volatility = 0.02,
): Product => ({
  id, cat, icon, nameFr, nameAr, unit, step, gramsPerUnit,
  per100g: { kcal: m[0], protein: m[1], carbs: m[2], fat: m[3] },
  demo: { souk, supermarket }, volatility,
});

export const PRODUCTS: Product[] = [
  p('semoule',         'grains',     'grain',           'Semoule',              'سميد',              'kg',    0.1,  1000, [360, 12.7, 72.8, 1.1],  90,   110, 0.006),
  p('riz',             'grains',     'rice',            'Riz',                  'أرز',               'kg',    0.1,  1000, [360, 7, 79, 0.6],       200,  230, 0.01),
  p('pates',           'grains',     'pasta',           'Pâtes',                'معكرونة',           'kg',    0.1,  1000, [358, 12.5, 72, 1.5],    140,  170, 0.008),
  p('pain',            'grains',     'baguette',        'Baguette',             'خبز',               'piece', 1,    250,  [270, 9, 55, 1.5],       15,   15,  0),
  p('avoine',          'grains',     'bowl-mix',        'Flocons d’avoine',     'شوفان',             'kg',    0.1,  1000, [389, 16.9, 66, 6.9],    null, 520, 0.008),
  p('escalope-poulet', 'meat',       'food-drumstick',  'Escalope de poulet',   'صدر دجاج',          'kg',    0.1,  1000, [120, 22.5, 0, 2.6],     950,  1100, 0.03),
  p('poulet-entier',   'meat',       'food-turkey',     'Poulet entier',        'دجاج كامل',         'kg',    0.25, 700,  [215, 18.6, 0, 15.1],    420,  480, 0.035),
  p('viande-hachee',   'meat',       'food-steak',      'Viande hachée',        'لحم مفروم',         'kg',    0.1,  1000, [215, 18.6, 0, 15],      1800, 1950, 0.015),
  p('oeuf',            'dairy',      'egg',             'Œufs',                 'بيض',               'piece', 1,    50,   [143, 12.6, 0.7, 9.5],   20,   22,  0.025),
  p('lait-sachet',     'dairy',      'cup',             'Lait en sachet',       'حليب الأكياس',      'l',     0.5,  1030, [46, 3.2, 4.8, 1.5],     25,   null, 0),
  p('lben',            'dairy',      'cup-water',       'Lben',                 'لبن',               'l',     0.5,  1030, [40, 3, 4.5, 1.5],       100,  110, 0.01),
  p('yaourt',          'dairy',      'cup-outline',     'Yaourt nature',        'زبادي',             'piece', 1,    100,  [61, 3.5, 4.7, 3.3],     30,   35,  0.01),
  p('thon-huile',      'fish',       'fish',            'Thon à l’huile 160 g', 'تونة بالزيت',       'pack',  1,    112,  [190, 26, 0, 9],         300,  330, 0.012),
  p('sardines',        'fish',       'fishbowl-outline','Sardines fraîches',    'سردين طازج',        'kg',    0.25, 600,  [135, 20, 0, 6],         600,  null, 0.06),
  p('lentilles',       'legumes',    'seed',            'Lentilles',            'عدس',               'kg',    0.1,  1000, [352, 24.6, 63, 1.1],    300,  340, 0.01),
  p('pois-chiches',    'legumes',    'seed-outline',    'Pois chiches',         'حمص',               'kg',    0.1,  1000, [364, 19.3, 61, 6],      380,  420, 0.01),
  p('haricots',        'legumes',    'sprout',          'Haricots blancs',      'فاصولياء بيضاء',    'kg',    0.1,  1000, [333, 23.4, 60, 0.8],    360,  400, 0.01),
  p('pomme-de-terre',  'vegetables', 'circle-slice-8',  'Pomme de terre',       'بطاطس',             'kg',    0.25, 850,  [77, 2, 17, 0.1],        80,   110, 0.04),
  p('tomates',         'vegetables', 'fruit-cherries',  'Tomates',              'طماطم',             'kg',    0.25, 950,  [18, 0.9, 3.9, 0.2],     120,  160, 0.06),
  p('oignons',         'vegetables', 'circle-double',   'Oignons',              'بصل',               'kg',    0.25, 900,  [40, 1.1, 9.3, 0.1],     70,   95,  0.04),
  p('carottes',        'vegetables', 'carrot',          'Carottes',             'جزر',               'kg',    0.25, 900,  [41, 0.9, 9.6, 0.2],     90,   120, 0.04),
  p('courgettes',      'vegetables', 'chili-mild',      'Courgettes',           'كوسة',              'kg',    0.25, 950,  [17, 1.2, 3.1, 0.3],     100,  140, 0.05),
  p('poivrons',        'vegetables', 'chili-mild-outline','Poivrons',           'فلفل حلو',          'kg',    0.25, 850,  [20, 0.9, 4.6, 0.2],     150,  200, 0.06),
  p('piments',         'vegetables', 'chili-hot',       'Piments verts',        'فلفل حار',          'kg',    0.1,  900,  [40, 2, 9.5, 0.2],       200,  250, 0.07),
  p('aubergines',      'vegetables', 'chili-medium-outline',        'Aubergines',           'باذنجان',           'kg',    0.25, 900,  [25, 1, 5.9, 0.2],       100,  140, 0.05),
  p('concombres',      'vegetables', 'leaf',            'Concombres',           'خيار',              'kg',    0.25, 950,  [15, 0.7, 3.6, 0.1],     90,   120, 0.05),
  p('laitue',          'vegetables', 'sprout-outline',  'Laitue',               'خس',                'piece', 1,    250,  [15, 1.4, 2.9, 0.2],     60,   80,  0.05),
  p('haricots-verts',  'vegetables', 'grass',           'Haricots verts',       'فاصولياء خضراء',    'kg',    0.25, 950,  [31, 1.8, 7, 0.2],       250,  300, 0.05),
  p('petits-pois',     'vegetables', 'dots-circle',     'Petits pois',          'بازلاء',            'kg',    0.25, 450,  [81, 5.4, 14.5, 0.4],    200,  250, 0.05),
  p('navets',          'vegetables', 'circle-outline',  'Navets',               'لفت',               'kg',    0.25, 850,  [28, 0.9, 6.4, 0.1],     80,   100, 0.04),
  p('citrouille',      'vegetables', 'pumpkin',         'Citrouille',           'قرع',               'kg',    0.25, 750,  [26, 1, 6.5, 0.1],       80,   100, 0.04),
  p('ail',             'vegetables', 'flower-tulip-outline','Ail',              'ثوم',               'kg',    0.05, 850,  [149, 6.4, 33, 0.5],     800,  1000, 0.03),

  p('bananes',         'fruits',     'fruit-pineapple', 'Bananes',              'موز',               'kg',    0.25, 650,  [89, 1.1, 22.8, 0.3],    350,  380, 0.02),
  p('dattes',          'fruits',     'palm-tree',       'Dattes Deglet Nour',   'تمر دقلة نور',      'kg',    0.1,  900,  [282, 2.5, 75, 0.4],     700,  850, 0.015),
  p('oranges',         'fruits',     'fruit-citrus',    'Oranges',              'برتقال',            'kg',    0.5,  730,  [47, 0.9, 11.8, 0.1],    200,  250, 0.03),
  p('clementines',     'fruits',     'fruit-citrus',    'Clémentines',          'يوسفي',             'kg',    0.5,  750,  [53, 0.8, 13.3, 0.3],    220,  260, 0.03),
  p('citrons',         'fruits',     'fruit-citrus',    'Citrons',              'ليمون',             'kg',    0.25, 650,  [29, 1.1, 9.3, 0.3],     250,  300, 0.04),
  p('pommes',          'fruits',     'food-apple',      'Pommes',               'تفاح',              'kg',    0.5,  880,  [52, 0.3, 13.8, 0.2],    350,  400, 0.02),
  p('poires',          'fruits',     'fruit-pear',      'Poires',               'إجاص',              'kg',    0.5,  900,  [57, 0.4, 15.2, 0.1],    380,  420, 0.02),
  p('raisins',         'fruits',     'fruit-grapes',    'Raisins',              'عنب',               'kg',    0.5,  950,  [69, 0.7, 18.1, 0.2],    300,  350, 0.04),
  p('pasteque',        'fruits',     'fruit-watermelon','Pastèque',             'بطيخ أحمر',              'kg',    1,    600,  [30, 0.6, 7.6, 0.2],     60,   80,  0.05),
  p('melon',           'fruits',     'circle-slice-6',  'Melon',                'شمّام',              'kg',    1,    600,  [34, 0.8, 8.2, 0.2],     100,  130, 0.05),
  p('figues',          'fruits',     'water-outline',   'Figues',               'تين',               'kg',    0.25, 950,  [74, 0.8, 19.2, 0.3],    400,  500, 0.04),
  p('abricots',        'fruits',     'circle-half-full','Abricots',             'مشمش',              'kg',    0.25, 920,  [48, 1.4, 11.1, 0.4],    250,  300, 0.04),
  p('peches',          'fruits',     'circle-slice-4',  'Pêches',               'خوخ',               'kg',    0.25, 900,  [39, 0.9, 9.5, 0.3],     250,  300, 0.04),
  p('fraises',         'fruits',     'heart-outline',   'Fraises',              'فراولة',            'kg',    0.25, 950,  [32, 0.7, 7.7, 0.3],     300,  400, 0.05),
  p('grenades',        'fruits',     'circle-multiple-outline','Grenades',      'رمان',              'kg',    0.5,  550,  [83, 1.7, 18.7, 1.2],    300,  350, 0.03),

  p('agneau',          'meat',       'sheep',           'Viande d’agneau',      'لحم الغنم',         'kg',    0.25, 800,  [250, 17, 0, 20],        2600, 2900, 0.02),
  p('cachir',          'meat',       'sausage',         'Cachir',               'كاشير',             'kg',    0.1,  1000, [220, 12, 5, 17],        900,  1000, 0.01),
  p('merlan',          'fish',       'fish',            'Merlan',               'سمك البياض',             'kg',    0.25, 550,  [90, 18.3, 0, 1.3],      900,  null, 0.06),
  p('crevettes',       'fish',       'jellyfish-outline','Crevettes',           'جمبري',             'kg',    0.25, 500,  [85, 20, 0, 0.5],        2200, 2600, 0.05),
  p('fromage-fondu',   'dairy',      'cheese',          'Fromage fondu (8 portions)','جبن ذائب (8 قطع)', 'pack',  1,    133,  [300, 13, 6, 25],        180,  200, 0.01),
  p('camembert',       'dairy',      'cheese',          'Camembert',            'جبن كامومبير',      'piece', 1,    250,  [300, 20, 0.5, 24],      250,  280, 0.01),
  p('beurre',          'dairy',      'cube-outline',    'Beurre 250 g',         'زبدة 250 غ',        'pack',  1,    250,  [717, 0.9, 0.1, 81],     null, 700, 0.01),
  p('lait-uht',        'dairy',      'cup',             'Lait UHT demi-écrémé', 'حليب معقّم',        'l',     0.5,  1030, [46, 3.2, 4.8, 1.5],     null, 150, 0.01),

  p('huile-table',     'oils',       'bottle-tonic',    'Huile de table',       'زيت المائدة',       'l',     0.05, 920,  [884, 0, 0, 100],        250,  250, 0),
  p('huile-olive',     'oils',       'bottle-tonic-outline','Huile d’olive',    'زيت الزيتون',       'l',     0.05, 915,  [884, 0, 0, 100],        1000, 1200, 0.01),

  p('sucre',           'pantry',     'cube-outline',    'Sucre',                'سكر',               'kg',    0.25, 1000, [400, 0, 100, 0],        95,   100, 0),
  p('farine',          'pantry',     'sack',            'Farine',               'دقيق',             'kg',    0.5,  1000, [364, 10, 76, 1],        70,   90,  0.005),
  p('cafe',            'pantry',     'coffee',          'Café moulu 250 g',     'قهوة مطحونة 250 غ', 'pack',  1,    250,  [0, 0, 0, 0],            400,  450, 0.015),
  p('the-vert',        'pantry',     'tea',             'Thé vert 250 g',       'شاي أخضر 250 غ',    'pack',  1,    250,  [0, 0, 0, 0],            250,  300, 0.01),
  p('tomate-concentree','pantry',    'food-variant',    'Concentré de tomate 400 g','معجون طماطم 400 غ','pack', 1,    400,  [82, 4.3, 18.9, 0.5],    180,  200, 0.01),
  p('miel',            'pantry',     'beehive-outline', 'Miel',                 'عسل',               'kg',    0.25, 1000, [304, 0.3, 82, 0],       3500, 4000, 0.01),
  p('eau-minerale',    'pantry',     'bottle-soda-classic-outline','Eau minérale 1,5 L','ماء معدني 1.5 ل','piece', 1, 1500, [0, 0, 0, 0],          40,   45,  0),

  p('bonbonne-butane', 'household',  'gas-cylinder',    'Bonbonne de gaz butane','قارورة غاز البوتان','piece', 1,   1,    [0, 0, 0, 0],            250,  null, 0),
  p('lessive',         'household',  'washing-machine', 'Lessive 1 kg',         'مسحوق الغسيل 1 كغ', 'pack',  1,    1,    [0, 0, 0, 0],            450,  500, 0.01),
  p('liquide-vaisselle','household', 'dishwasher',      'Liquide vaisselle 1 L','سائل غسل الأواني 1 ل','pack', 1,   1,    [0, 0, 0, 0],            200,  250, 0.01),
  p('savon',           'household',  'hand-wash-outline','Savon',               'صابون',             'piece', 1,    1,    [0, 0, 0, 0],            80,   100, 0.01),
  p('papier-toilette', 'household',  'paper-roll-outline','Papier toilette (4)', 'ورق صحي (4)',      'pack',  1,    1,    [0, 0, 0, 0],            250,  280, 0.01),
  p('dentifrice',      'household',  'toothbrush-paste', 'Dentifrice',          'معجون أسنان',       'piece', 1,    1,    [0, 0, 0, 0],            200,  250, 0.01),
];

/** Has meaningful nutrition data (food vs household / zero-calorie items) */
export const isFood = (p: Product) => p.per100g.kcal > 0;

export const PRODUCT_BY_ID = Object.fromEntries(PRODUCTS.map((x) => [x.id, x])) as Record<string, Product>;

export const CATEGORIES: { id: Category | 'all'; icon: IconName }[] = [
  { id: 'all', icon: 'view-grid-outline' },
  { id: 'fruits', icon: 'fruit-citrus' },
  { id: 'vegetables', icon: 'carrot' },
  { id: 'meat', icon: 'food-drumstick' },
  { id: 'fish', icon: 'fish' },
  { id: 'dairy', icon: 'cheese' },
  { id: 'grains', icon: 'grain' },
  { id: 'legumes', icon: 'seed' },
  { id: 'oils', icon: 'bottle-tonic' },
  { id: 'pantry', icon: 'basket-outline' },
  { id: 'household', icon: 'spray-bottle' },
];

/** Colour per category: [bubble background, icon colour] */
export const CAT_COLORS: Record<Category, [string, string]> = {
  pantry: ['#EDE9FE', '#6D28D9'],
  household: ['#E0F2FE', '#0E7490'],
  grains: ['#FEF3C7', '#B45309'],
  meat: ['#FFE4E6', '#BE123C'],
  fish: ['#E0F2FE', '#0369A1'],
  dairy: ['#F1F5F9', '#475569'],
  legumes: ['#ECFCCB', '#4D7C0F'],
  vegetables: ['#FFEDD5', '#C2410C'],
  fruits: ['#FCE7F3', '#BE185D'],
  oils: ['#FEF9C3', '#A16207'],
};

/** "Reference basket" used for the price-index card: a household's weekly staples. */
export const REFERENCE_BASKET: Record<string, number> = {
  semoule: 2, 'huile-table': 1, 'poulet-entier': 1.5, 'pomme-de-terre': 3, oeuf: 30,
  'lait-sachet': 7, lentilles: 1, tomates: 2, oignons: 1, pain: 14,
};

export interface Recipe {
  id: string;
  icon: IconName;
  color: [string, string];
  portions: number;
  items: Record<string, number>;   // productId → quantity in product unit
}

export const RECIPES: Recipe[] = [
  { id: 'chicken-rice', icon: 'food-drumstick', color: ['#FFE4E6', '#BE123C'], portions: 5,
    items: { 'escalope-poulet': 1, riz: 0.5, tomates: 0.5, oignons: 0.25, 'huile-table': 0.05 } },
  { id: 'lentils-eggs', icon: 'seed', color: ['#ECFCCB', '#4D7C0F'], portions: 4,
    items: { lentilles: 0.5, oeuf: 8, oignons: 0.25, tomates: 0.5, 'huile-table': 0.05 } },
  { id: 'couscous', icon: 'grain', color: ['#FEF3C7', '#B45309'], portions: 6,
    items: { semoule: 1, 'poulet-entier': 1.5, 'pomme-de-terre': 0.5, carottes: 0.5, 'pois-chiches': 0.25, 'huile-table': 0.05 } },
  { id: 'sardines', icon: 'fish', color: ['#E0F2FE', '#0369A1'], portions: 4,
    items: { sardines: 1, 'pomme-de-terre': 1, tomates: 0.5, 'huile-table': 0.05 } },
  { id: 'oats-bowl', icon: 'bowl-mix', color: ['#FCE7F3', '#BE185D'], portions: 5,
    items: { avoine: 0.4, 'lait-sachet': 2, bananes: 0.5, dattes: 0.2 } },
  { id: 'tuna-pasta', icon: 'pasta', color: ['#E0E7FF', '#4338CA'], portions: 4,
    items: { pates: 0.5, 'thon-huile': 2, tomates: 0.5, oignons: 0.2, 'huile-table': 0.03 } },
];

export interface Wilaya { code: number; fr: string; ar: string; climate: 'coast' | 'highlands' | 'sahara' }

export const WILAYAS: Wilaya[] = [
  { code: 16, fr: 'Alger', ar: 'الجزائر', climate: 'coast' },
  { code: 31, fr: 'Oran', ar: 'وهران', climate: 'coast' },
  { code: 25, fr: 'Constantine', ar: 'قسنطينة', climate: 'highlands' },
  { code: 23, fr: 'Annaba', ar: 'عنابة', climate: 'coast' },
  { code: 9, fr: 'Blida', ar: 'البليدة', climate: 'coast' },
  { code: 19, fr: 'Sétif', ar: 'سطيف', climate: 'highlands' },
  { code: 5, fr: 'Batna', ar: 'باتنة', climate: 'highlands' },
  { code: 6, fr: 'Béjaïa', ar: 'بجاية', climate: 'coast' },
  { code: 15, fr: 'Tizi Ouzou', ar: 'تيزي وزو', climate: 'coast' },
  { code: 13, fr: 'Tlemcen', ar: 'تلمسان', climate: 'coast' },
  { code: 22, fr: 'Sidi Bel Abbès', ar: 'سيدي بلعباس', climate: 'highlands' },
  { code: 17, fr: 'Djelfa', ar: 'الجلفة', climate: 'highlands' },
  { code: 7, fr: 'Biskra', ar: 'بسكرة', climate: 'sahara' },
  { code: 30, fr: 'Ouargla', ar: 'ورقلة', climate: 'sahara' },
  { code: 47, fr: 'Ghardaïa', ar: 'غرداية', climate: 'sahara' },
  { code: 8, fr: 'Béchar', ar: 'بشار', climate: 'sahara' },
  { code: 11, fr: 'Tamanrasset', ar: 'تمنراست', climate: 'sahara' },
  { code: 1, fr: 'Adrar', ar: 'أدرار', climate: 'sahara' },
];

export const WILAYA_BY_CODE = Object.fromEntries(WILAYAS.map((w) => [w.code, w])) as Record<number, Wilaya>;
