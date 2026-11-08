-- =============================================================================
-- DZ-Routine & Utility Tracker — PostgreSQL schema (PG 15+; uses NULLS NOT DISTINCT)
-- Money: NUMERIC(12,2) in DZD, never float. Time: timestamptz, business day = Africa/Algiers.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;     -- fuzzy product search (fr / ar / darja aliases)
CREATE EXTENSION IF NOT EXISTS btree_gist;  -- exclusion constraint on override validity ranges

-- -----------------------------------------------------------------------------
-- Enums & domains
-- Market kinds are a TEXT domain (not an enum) so they can be used in immutable
-- index / exclusion expressions. 'all' is only valid in *scope* columns.
-- -----------------------------------------------------------------------------
CREATE TYPE user_role    AS ENUM ('user', 'moderator', 'admin');
CREATE TYPE locale_code  AS ENUM ('fr', 'ar-dz');
CREATE TYPE price_unit   AS ENUM ('kg', 'l', 'piece', 'pack');
CREATE TYPE source_kind  AS ENUM ('crowd', 'admin', 'field_agent', 'scraper', 'partner_feed', 'official');
CREATE TYPE obs_status   AS ENUM ('pending', 'accepted', 'flagged', 'rejected');
CREATE TYPE fitness_goal AS ENUM ('cut', 'maintain', 'bulk');
CREATE TYPE routine_kind AS ENUM ('gym', 'sport', 'hydration', 'grocery', 'meal_prep', 'task', 'custom');
CREATE TYPE anchor_kind  AS ENUM ('clock', 'prayer', 'after_routine', 'wake');
CREATE TYPE prayer_name  AS ENUM ('fajr', 'dhuhr', 'asr', 'maghrib', 'isha');
CREATE TYPE ramadan_mode AS ENUM ('unchanged', 'after_iftar', 'before_suhoor', 'paused');

CREATE DOMAIN market_kind  AS text CHECK (VALUE IN ('souk', 'supermarket', 'hanout', 'wholesale', 'online'));
CREATE DOMAIN market_scope AS text CHECK (VALUE IN ('all', 'souk', 'supermarket', 'hanout', 'wholesale', 'online'));
CREATE DOMAIN dzd          AS numeric(12,2) CHECK (VALUE >= 0);

-- -----------------------------------------------------------------------------
-- Geography (do not hard-code a wilaya count: the administrative map changes)
-- -----------------------------------------------------------------------------
CREATE TABLE wilayas (
  code     smallint PRIMARY KEY,
  name_fr  text NOT NULL,
  name_ar  text NOT NULL,
  -- Climate band drives hydration targets (Sahara wilayas need more water)
  climate  text NOT NULL DEFAULT 'mediterranean' CHECK (climate IN ('mediterranean', 'highlands', 'saharan'))
);

-- -----------------------------------------------------------------------------
-- Users
-- -----------------------------------------------------------------------------
CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164    text UNIQUE,                        -- phone-first sign-up (+213…)
  email         text UNIQUE,
  password_hash text,
  role          user_role NOT NULL DEFAULT 'user',
  created_at    timestamptz NOT NULL DEFAULT now(),
  deleted_at    timestamptz,
  CHECK (phone_e164 IS NOT NULL OR email IS NOT NULL)
);

CREATE TABLE user_profiles (
  user_id           uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name      text NOT NULL,
  locale            locale_code NOT NULL DEFAULT 'fr',
  wilaya_code       smallint REFERENCES wilayas(code),
  preferred_market  market_scope NOT NULL DEFAULT 'all',
  sex               text CHECK (sex IN ('m', 'f')),
  birth_year        smallint CHECK (birth_year BETWEEN 1920 AND 2020),
  height_cm         smallint CHECK (height_cm BETWEEN 100 AND 250),
  weight_kg         numeric(5,2) CHECK (weight_kg BETWEEN 25 AND 350),
  goal              fitness_goal NOT NULL DEFAULT 'maintain',
  daily_budget_dzd  dzd,
  kcal_target       integer CHECK (kcal_target BETWEEN 800 AND 8000),
  protein_g_target  integer CHECK (protein_g_target BETWEEN 0 AND 500),
  water_ml_target   integer CHECK (water_ml_target BETWEEN 500 AND 10000),
  -- Crowd trust score: raised when a user's submissions get accepted / upvoted
  reputation        integer NOT NULL DEFAULT 0,
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE body_metrics (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  measured_at  timestamptz NOT NULL DEFAULT now(),
  weight_kg    numeric(5,2) NOT NULL,
  body_fat_pct numeric(4,1)
);
CREATE INDEX ON body_metrics (user_id, measured_at DESC);

-- -----------------------------------------------------------------------------
-- Product catalog + nutrition
-- -----------------------------------------------------------------------------
CREATE TABLE product_categories (
  id        smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug      text UNIQUE NOT NULL,                   -- 'vegetables', 'meat', 'dairy', 'canned_fish'…
  parent_id smallint REFERENCES product_categories(id),
  name_fr   text NOT NULL,
  name_ar   text NOT NULL
);

-- array_to_string() is only STABLE, so it can't feed a generated column / index directly.
CREATE FUNCTION immutable_join(text[]) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$ SELECT array_to_string($1, ' ') $$;

CREATE TABLE products (
  id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug               text UNIQUE NOT NULL,          -- 'semoule-fine', 'thon-huile-160g-brand-x'
  category_id        smallint NOT NULL REFERENCES product_categories(id),
  -- Branded variant -> generic product (e.g. a given tuna brand -> 'thon-huile').
  -- Price index is computed per product; generics aggregate their variants.
  generic_product_id bigint REFERENCES products(id),
  brand              text,
  name_fr            text NOT NULL,
  name_ar            text NOT NULL,                 -- MSA
  name_darja         text NOT NULL,                 -- e.g. 'دحي' for eggs, 'سميد' for semolina
  aliases            text[] NOT NULL DEFAULT '{}',  -- 'smid', 'batata', 'lben'…
  base_unit          price_unit NOT NULL,           -- unit prices are normalised to this
  grams_per_unit     numeric(8,2) NOT NULL CHECK (grams_per_unit > 0),  -- edible g per base unit
  is_staple          boolean NOT NULL DEFAULT false,
  is_regulated       boolean NOT NULL DEFAULT false, -- state-capped / subsidised (milk sachet, bread…)
  active             boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now(),
  search_text        text GENERATED ALWAYS AS (
    lower(name_fr || ' ' || name_ar || ' ' || name_darja || ' ' || immutable_join(aliases))
  ) STORED
);
CREATE INDEX products_search_idx ON products USING gin (search_text gin_trgm_ops);

CREATE TABLE nutrition_facts (
  product_id   bigint PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
  kcal_100g    numeric(6,1) NOT NULL CHECK (kcal_100g >= 0),
  protein_100g numeric(5,1) NOT NULL CHECK (protein_100g >= 0),
  carbs_100g   numeric(5,1) NOT NULL CHECK (carbs_100g >= 0),
  fat_100g     numeric(5,1) NOT NULL CHECK (fat_100g >= 0),
  fiber_100g   numeric(5,1),
  sodium_mg_100g numeric(7,1),
  source       text NOT NULL CHECK (source IN ('label', 'ciqual', 'usda', 'lab', 'estimate')),
  verified_by  uuid REFERENCES users(id),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- Brand evaluations (e.g. canned tuna: taste, oil quality, drained weight honesty)
CREATE TABLE product_reviews (
  user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id     bigint NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  rating         smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  -- Measured drained weight lets the app expose "real protein per DZD" vs the label
  drained_weight_g numeric(6,1),
  comment        text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);

-- -----------------------------------------------------------------------------
-- Markets & data sources
-- -----------------------------------------------------------------------------
CREATE TABLE markets (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name         text NOT NULL,                       -- 'Souk El Harrach', 'Uno Bab Ezzouar'
  market_type  market_kind NOT NULL,
  chain        text,                                -- 'uno', 'carrefour', 'ardis'… NULL for souks
  wilaya_code  smallint NOT NULL REFERENCES wilayas(code),
  commune      text,
  lat          numeric(9,6),
  lng          numeric(9,6),
  verified     boolean NOT NULL DEFAULT false,
  created_by   uuid REFERENCES users(id)
);
CREATE INDEX ON markets (wilaya_code, market_type);

CREATE TABLE price_sources (
  id          smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug        text UNIQUE NOT NULL,                 -- 'crowd', 'admin', 'csv-field-agents', 'partner-x'
  kind        source_kind NOT NULL,
  name        text NOT NULL,
  base_trust  numeric(3,2) NOT NULL DEFAULT 0.50 CHECK (base_trust BETWEEN 0 AND 1),
  config      jsonb NOT NULL DEFAULT '{}',          -- cron, url, selectors, wilaya, market_type…
  active      boolean NOT NULL DEFAULT true,
  last_run_at timestamptz
);

-- External SKU / label -> canonical product mapping, per source
CREATE TABLE product_source_mappings (
  source_id    smallint NOT NULL REFERENCES price_sources(id) ON DELETE CASCADE,
  external_ref text NOT NULL,
  product_id   bigint NOT NULL REFERENCES products(id),
  -- multiply the source's quantity by this to get base units (e.g. '500g pack' -> 0.5 kg)
  unit_factor  numeric(10,4) NOT NULL DEFAULT 1 CHECK (unit_factor > 0),
  PRIMARY KEY (source_id, external_ref)
);

CREATE TABLE ingest_runs (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_id    smallint NOT NULL REFERENCES price_sources(id),
  started_at   timestamptz NOT NULL DEFAULT now(),
  finished_at  timestamptz,
  status       text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'succeeded', 'failed')),
  n_seen       integer NOT NULL DEFAULT 0,
  n_inserted   integer NOT NULL DEFAULT 0,
  n_flagged    integer NOT NULL DEFAULT 0,
  n_unmatched  integer NOT NULL DEFAULT 0,
  error        text,
  triggered_by uuid REFERENCES users(id)            -- NULL = scheduler
);

-- Records a source sent that we could not map to a product: the admin mapping queue
CREATE TABLE ingest_unmatched (
  source_id    smallint NOT NULL REFERENCES price_sources(id) ON DELETE CASCADE,
  external_ref text NOT NULL,
  raw_name     text NOT NULL,
  sample       jsonb NOT NULL,
  seen_count   integer NOT NULL DEFAULT 1,
  first_seen   timestamptz NOT NULL DEFAULT now(),
  last_seen    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source_id, external_ref)
);

-- -----------------------------------------------------------------------------
-- Price history (append-only, partitioned monthly)
-- -----------------------------------------------------------------------------
CREATE TABLE price_observations (
  id              bigint GENERATED ALWAYS AS IDENTITY,
  product_id      bigint NOT NULL REFERENCES products(id),
  market_id       bigint REFERENCES markets(id),
  wilaya_code     smallint NOT NULL REFERENCES wilayas(code),
  market_type     market_kind NOT NULL,
  source_id       smallint NOT NULL REFERENCES price_sources(id),
  submitted_by    uuid REFERENCES users(id),        -- crowd / admin author
  ingest_run_id   bigint REFERENCES ingest_runs(id),
  -- What was actually seen ("350 DA for a 500 g pack")…
  raw_price_dzd   dzd NOT NULL CHECK (raw_price_dzd > 0),
  raw_quantity    numeric(10,3) NOT NULL CHECK (raw_quantity > 0),
  -- …and the normalised price per products.base_unit used by every aggregate
  unit_price_dzd  dzd NOT NULL CHECK (unit_price_dzd > 0),
  observed_at     timestamptz NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  status          obs_status NOT NULL DEFAULT 'pending',
  status_reason   text,                             -- 'iqr_outlier', 'no_baseline', 'mod:<id>'…
  trust_weight    numeric(3,2) NOT NULL DEFAULT 0.50 CHECK (trust_weight BETWEEN 0 AND 1),
  photo_url       text,                             -- receipt / price-tag photo
  dedupe_hash     text NOT NULL,                    -- idempotent scraper re-runs
  PRIMARY KEY (id, observed_at),
  UNIQUE (dedupe_hash, observed_at)
) PARTITION BY RANGE (observed_at);

-- Create partitions ahead of time with pg_partman or the nightly job (see backend/src/jobs).
CREATE TABLE price_observations_2026_11 PARTITION OF price_observations
  FOR VALUES FROM ('2026-11-01 00:00+01') TO ('2026-12-01 00:00+01');
CREATE TABLE price_observations_2026_12 PARTITION OF price_observations
  FOR VALUES FROM ('2026-12-01 00:00+01') TO ('2027-01-01 00:00+01');
CREATE TABLE price_observations_default PARTITION OF price_observations DEFAULT;

CREATE INDEX price_obs_lookup_idx ON price_observations (product_id, wilaya_code, market_type, observed_at DESC)
  WHERE status = 'accepted';
CREATE INDEX price_obs_review_idx ON price_observations (status, created_at) WHERE status IN ('pending', 'flagged');
CREATE INDEX price_obs_user_idx   ON price_observations (submitted_by, created_at DESC);

-- Community confirmation ("I saw the same price") feeds reputation & auto-accept
CREATE TABLE price_votes (
  observation_id  bigint NOT NULL,
  observed_at     timestamptz NOT NULL,
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vote            smallint NOT NULL CHECK (vote IN (-1, 1)),
  created_at      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (observation_id, observed_at, user_id),
  FOREIGN KEY (observation_id, observed_at) REFERENCES price_observations (id, observed_at) ON DELETE CASCADE
);

-- Admin overrides: win over computed index while valid. NULL wilaya = national.
CREATE TABLE price_overrides (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id    bigint NOT NULL REFERENCES products(id),
  wilaya_code   smallint REFERENCES wilayas(code),
  market_scope  market_scope NOT NULL DEFAULT 'all',
  price_dzd     dzd NOT NULL CHECK (price_dzd > 0),
  valid         tstzrange NOT NULL CHECK (NOT isempty(valid)),
  reason        text NOT NULL,                      -- 'prix plafonné — arrêté du …', 'scraper broken'
  created_by    uuid NOT NULL REFERENCES users(id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  revoked_at    timestamptz,
  revoked_by    uuid REFERENCES users(id),
  -- No two live overrides for the same product + scope may overlap in time
  EXCLUDE USING gist (
    product_id WITH =,
    (COALESCE(wilaya_code, 0)) WITH =,
    (market_scope::text) WITH =,
    valid WITH &&
  ) WHERE (revoked_at IS NULL)
);

-- Daily rollup (rolling 7-day window), one row per product × day × scope.
-- wilaya_code NULL = national; market_scope 'all' = every market type.
CREATE TABLE price_index_daily (
  product_id    bigint NOT NULL REFERENCES products(id),
  day           date NOT NULL,
  wilaya_code   smallint REFERENCES wilayas(code),
  market_scope  market_scope NOT NULL,
  median_dzd    dzd NOT NULL,
  p25_dzd       dzd NOT NULL,
  p75_dzd       dzd NOT NULL,
  min_dzd       dzd NOT NULL,
  max_dzd       dzd NOT NULL,
  n_obs         integer NOT NULL,
  n_sources     integer NOT NULL,
  computed_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT price_index_daily_scope_uq UNIQUE NULLS NOT DISTINCT (product_id, day, wilaya_code, market_scope)
);
CREATE INDEX ON price_index_daily (wilaya_code, market_scope, day DESC);

-- Recompute one Algiers-local day from accepted observations in the trailing 7 days.
-- GROUPING SETS produce all four scopes in one pass: local×type, local×all, national×type, national×all.
-- Idempotent: safe to re-run after moderation changes or late scraper data.
CREATE OR REPLACE FUNCTION refresh_price_index(p_day date) RETURNS integer
LANGUAGE plpgsql AS $$
DECLARE
  v_from timestamptz := ((p_day - 6)::timestamp AT TIME ZONE 'Africa/Algiers');
  v_to   timestamptz := ((p_day + 1)::timestamp AT TIME ZONE 'Africa/Algiers');
  v_rows integer;
BEGIN
  INSERT INTO price_index_daily AS t
    (product_id, day, wilaya_code, market_scope, median_dzd, p25_dzd, p75_dzd, min_dzd, max_dzd, n_obs, n_sources, computed_at)
  SELECT o.product_id, p_day, o.wilaya_code, COALESCE(o.market_type::text, 'all'),
         round(percentile_cont(0.50) WITHIN GROUP (ORDER BY o.unit_price_dzd)::numeric, 2),
         round(percentile_cont(0.25) WITHIN GROUP (ORDER BY o.unit_price_dzd)::numeric, 2),
         round(percentile_cont(0.75) WITHIN GROUP (ORDER BY o.unit_price_dzd)::numeric, 2),
         min(o.unit_price_dzd), max(o.unit_price_dzd),
         count(*), count(DISTINCT o.source_id), now()
  FROM price_observations o
  WHERE o.status = 'accepted' AND o.observed_at >= v_from AND o.observed_at < v_to
  GROUP BY GROUPING SETS (
    (o.product_id, o.wilaya_code, o.market_type),
    (o.product_id, o.wilaya_code),
    (o.product_id, o.market_type),
    (o.product_id)
  )
  ON CONFLICT ON CONSTRAINT price_index_daily_scope_uq DO UPDATE SET
    median_dzd = EXCLUDED.median_dzd, p25_dzd = EXCLUDED.p25_dzd, p75_dzd = EXCLUDED.p75_dzd,
    min_dzd = EXCLUDED.min_dzd, max_dzd = EXCLUDED.max_dzd, n_obs = EXCLUDED.n_obs,
    n_sources = EXCLUDED.n_sources, computed_at = EXCLUDED.computed_at;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  RETURN v_rows;
END $$;

-- -----------------------------------------------------------------------------
-- Price resolution: the single source of truth for "what does X cost here, now?"
-- Order: live admin override (most specific scope wins) → local index (≤ 14 days,
-- ≥ 3 obs) → national index (latest). Rows older than 7 days are flagged stale.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION current_prices(
  p_wilaya      smallint,
  p_market      market_scope DEFAULT 'all',
  p_product_ids bigint[]     DEFAULT NULL,
  p_at          timestamptz  DEFAULT now()
) RETURNS TABLE (
  product_id bigint, price_dzd numeric, p25_dzd numeric, p75_dzd numeric,
  n_obs integer, basis text, as_of timestamptz, is_stale boolean
) LANGUAGE sql STABLE AS $$
  SELECT p.id, r.price_dzd, r.p25_dzd, r.p75_dzd, r.n_obs, r.basis, r.as_of,
         r.as_of < p_at - interval '7 days'
  FROM products p
  CROSS JOIN LATERAL (
    SELECT c.* FROM (
      SELECT o.price_dzd::numeric, NULL::numeric AS p25_dzd, NULL::numeric AS p75_dzd, NULL::int AS n_obs,
             'override'::text AS basis, lower(o.valid) AS as_of, 1 AS tier,
             (o.wilaya_code IS NOT NULL)::int * 2 + (o.market_scope <> 'all')::int AS specificity
      FROM price_overrides o
      WHERE o.product_id = p.id AND o.revoked_at IS NULL AND o.valid @> p_at
        AND (o.wilaya_code IS NULL OR o.wilaya_code = p_wilaya)
        AND (o.market_scope = 'all' OR o.market_scope = p_market)
      UNION ALL
      (SELECT i.median_dzd, i.p25_dzd, i.p75_dzd, i.n_obs, 'local',
              (i.day::timestamp AT TIME ZONE 'Africa/Algiers'), 2, 0
       FROM price_index_daily i
       WHERE i.product_id = p.id AND i.wilaya_code = p_wilaya AND i.market_scope = p_market
         AND i.n_obs >= 3
         AND i.day BETWEEN (p_at AT TIME ZONE 'Africa/Algiers')::date - 14 AND (p_at AT TIME ZONE 'Africa/Algiers')::date
       ORDER BY i.day DESC LIMIT 1)
      UNION ALL
      (SELECT i.median_dzd, i.p25_dzd, i.p75_dzd, i.n_obs, 'national',
              (i.day::timestamp AT TIME ZONE 'Africa/Algiers'), 3, 0
       FROM price_index_daily i
       WHERE i.product_id = p.id AND i.wilaya_code IS NULL AND i.market_scope = p_market
         AND i.day <= (p_at AT TIME ZONE 'Africa/Algiers')::date
       ORDER BY i.day DESC LIMIT 1)
    ) c
    ORDER BY c.tier, c.specificity DESC, c.as_of DESC
    LIMIT 1
  ) r
  WHERE p.active AND (p_product_ids IS NULL OR p.id = ANY (p_product_ids));
$$;

-- -----------------------------------------------------------------------------
-- Routines & habit stacking
-- -----------------------------------------------------------------------------
CREATE TABLE routines (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind               routine_kind NOT NULL,
  title              text NOT NULL,
  icon               text,
  target_value       numeric(10,2),                 -- 3000 (ml), 60 (min), 4 (sets)…
  target_unit        text CHECK (target_unit IN ('ml', 'min', 'sets', 'reps', 'km', 'steps', 'dzd', 'times')),
  -- Anchoring: a clock time, a prayer (+/- offset), wake-up, or "right after routine X"
  anchor             anchor_kind NOT NULL DEFAULT 'clock',
  anchor_time        time,
  anchor_prayer      prayer_name,
  anchor_routine_id  uuid REFERENCES routines(id) ON DELETE SET NULL,
  offset_minutes     smallint NOT NULL DEFAULT 0,
  days_of_week       smallint NOT NULL DEFAULT 127 CHECK (days_of_week BETWEEN 1 AND 127), -- bit0 = Monday
  ramadan            ramadan_mode NOT NULL DEFAULT 'unchanged',
  reminder_enabled   boolean NOT NULL DEFAULT true,
  sort_order         smallint NOT NULL DEFAULT 0,
  active             boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (anchor = 'clock'         AND anchor_time IS NOT NULL) OR
    (anchor = 'prayer'        AND anchor_prayer IS NOT NULL) OR
    (anchor = 'after_routine' AND anchor_routine_id IS NOT NULL AND anchor_routine_id <> id) OR
    (anchor = 'wake')
  )
);
CREATE INDEX ON routines (user_id) WHERE active;

-- One row per completion event; hydration logs many small rows per day
CREATE TABLE routine_logs (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  routine_id  uuid NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  log_date    date NOT NULL,                        -- Algiers-local day, set by the API
  logged_at   timestamptz NOT NULL DEFAULT now(),
  value       numeric(10,2),                        -- e.g. 250 (ml)
  skipped     boolean NOT NULL DEFAULT false,
  note        text
);
CREATE INDEX ON routine_logs (user_id, log_date);
CREATE INDEX ON routine_logs (routine_id, log_date);

CREATE TABLE workout_sessions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  routine_id  uuid REFERENCES routines(id) ON DELETE SET NULL,
  started_at  timestamptz NOT NULL,
  ended_at    timestamptz,
  notes       text
);

CREATE TABLE workout_sets (
  session_id  uuid NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
  set_no      smallint NOT NULL,
  exercise    text NOT NULL,
  reps        smallint,
  weight_kg   numeric(6,2),
  duration_s  integer,
  PRIMARY KEY (session_id, set_no)
);

CREATE TABLE tasks (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  due_date    date,
  priority    smallint NOT NULL DEFAULT 2 CHECK (priority BETWEEN 1 AND 3),
  routine_id  uuid REFERENCES routines(id) ON DELETE SET NULL,
  done_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON tasks (user_id, due_date) WHERE done_at IS NULL;

-- -----------------------------------------------------------------------------
-- Grocery lists (budget + macro planning). Snapshots freeze the price used at
-- planning time; actual_price_dzd closes the loop as a crowd observation.
-- -----------------------------------------------------------------------------
CREATE TABLE grocery_lists (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  routine_id   uuid REFERENCES routines(id) ON DELETE SET NULL,  -- e.g. weekly meal-prep routine
  title        text NOT NULL,
  planned_for  date NOT NULL,
  wilaya_code  smallint NOT NULL REFERENCES wilayas(code),
  market_scope market_scope NOT NULL DEFAULT 'all',
  budget_dzd   dzd,
  status       text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'shopping', 'done')),
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON grocery_lists (user_id, planned_for DESC);

CREATE TABLE grocery_list_items (
  id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  list_id            uuid NOT NULL REFERENCES grocery_lists(id) ON DELETE CASCADE,
  product_id         bigint NOT NULL REFERENCES products(id),
  quantity           numeric(10,3) NOT NULL CHECK (quantity > 0),   -- in products.base_unit
  est_unit_price_dzd dzd,
  price_basis        text CHECK (price_basis IN ('override', 'local', 'national', 'manual')),
  priced_at          timestamptz,
  purchased          boolean NOT NULL DEFAULT false,
  actual_price_dzd   dzd,                          -- total paid for this line
  market_id          bigint REFERENCES markets(id),
  UNIQUE (list_id, product_id)
);
