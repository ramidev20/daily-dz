-- Minimal seed for local development.
-- Nutrition values are typical per-100 g references (CIQUAL / USDA style) and
-- should be verified against labels for branded products.
-- No prices are seeded: prices come from sources, never from fixtures.

INSERT INTO wilayas (code, name_fr, name_ar, climate) VALUES
  (16, 'Alger',       'الجزائر', 'mediterranean'),
  (31, 'Oran',        'وهران',   'mediterranean'),
  (25, 'Constantine', 'قسنطينة', 'highlands'),
  (19, 'Sétif',       'سطيف',    'highlands'),
  (30, 'Ouargla',     'ورقلة',   'saharan');

INSERT INTO product_categories (slug, name_fr, name_ar) VALUES
  ('grains',      'Céréales & féculents', 'حبوب'),
  ('oils',        'Huiles',               'زيوت'),
  ('poultry',     'Volaille',             'دواجن'),
  ('vegetables',  'Légumes',              'خضر'),
  ('eggs-dairy',  'Œufs & laitiers',      'بيض وألبان'),
  ('canned-fish', 'Conserves de poisson', 'معلبات السمك'),
  ('legumes',     'Légumineuses',         'بقوليات');

INSERT INTO products (slug, category_id, name_fr, name_ar, name_darja, aliases, base_unit, grams_per_unit, is_staple, is_regulated)
SELECT v.slug, c.id, v.name_fr, v.name_ar, v.name_darja, v.aliases, v.base_unit::price_unit, v.g, v.staple, v.regulated
FROM (VALUES
  ('semoule',          'grains',      'Semoule',               'سميد',         'سميد',      ARRAY['smid','semoule moyenne'], 'kg',    1000, true,  false),
  ('huile-table',      'oils',        'Huile de table',        'زيت المائدة',  'زيت',       ARRAY['zit','huile'],            'l',      920, true,  true),
  ('poulet-entier',    'poultry',     'Poulet entier',         'دجاج كامل',    'جاج',       ARRAY['djaj','poulet'],          'kg',     700, true,  false),
  ('escalope-poulet',  'poultry',     'Escalope de poulet',    'صدر دجاج',     'إسكالوب',   ARRAY['escalope'],               'kg',    1000, false, false),
  ('pomme-de-terre',   'vegetables',  'Pomme de terre',        'بطاطا',        'بطاطا',     ARRAY['batata'],                 'kg',     850, true,  false),
  ('oeuf',             'eggs-dairy',  'Œuf',                   'بيض',          'دحي',       ARRAY['dhi','oeufs'],            'piece',   50, true,  false),
  ('lben',             'eggs-dairy',  'Lben (lait fermenté)',  'لبن',          'لبن',       ARRAY['leben','lben sachet'],    'l',     1030, true,  false),
  ('thon-huile',       'canned-fish', 'Thon à l''huile 160 g', 'تونة بالزيت',  'طون',       ARRAY['thon','ton'],             'pack',   112, false, false),
  ('lentilles',        'legumes',     'Lentilles',             'عدس',          'عدس',       ARRAY['adess'],                  'kg',    1000, true,  false)
) AS v(slug, cat, name_fr, name_ar, name_darja, aliases, base_unit, g, staple, regulated)
JOIN product_categories c ON c.slug = v.cat;

INSERT INTO nutrition_facts (product_id, kcal_100g, protein_100g, carbs_100g, fat_100g, source)
SELECT p.id, v.kcal, v.p, v.c, v.f, 'estimate'
FROM (VALUES
  ('semoule',          360, 12.7, 72.8,   1.1),
  ('huile-table',      884,  0.0,  0.0, 100.0),
  ('poulet-entier',    215, 18.6,  0.0,  15.1),
  ('escalope-poulet',  120, 22.5,  0.0,   2.6),
  ('pomme-de-terre',    77,  2.0, 17.0,   0.1),
  ('oeuf',             143, 12.6,  0.7,   9.5),
  ('lben',              40,  3.0,  4.5,   1.5),
  ('thon-huile',       190, 26.0,  0.0,   9.0),
  ('lentilles',        352, 24.6, 63.0,   1.1)
) AS v(slug, kcal, p, c, f)
JOIN products p ON p.slug = v.slug;

INSERT INTO price_sources (slug, kind, name, base_trust, config) VALUES
  ('crowd',             'crowd',        'Contributions utilisateurs', 0.50, '{}'),
  ('admin',             'admin',        'Saisie administrateur',      0.95, '{}'),
  -- push-style (admin uploads the sheet), so no cron
  ('csv-field-agents',  'field_agent',  'Relevés terrain (CSV)',      0.85, '{"adapter": "csv"}');
-- A pull-style scraper is just another row, e.g.:
-- INSERT INTO price_sources (slug, kind, name, base_trust, config) VALUES ('retailer-x-alger', 'scraper', 'Retailer X — Alger', 0.70,
--   '{"adapter":"html","cron":"0 6 * * *","urls":["https://…"],"item":".product","name":".title","price":".price",
--     "ref":"data-sku","wilayaCode":16,"marketType":"supermarket"}');
