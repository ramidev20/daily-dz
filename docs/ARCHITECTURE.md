# DZ-Routine & Utility Tracker: Architecture

## 1. Stack decisions

| Layer | Choice | Why |
|---|---|---|
| Mobile | **Expo (React Native) + NativeWind** | One TS codebase for Android-first users (most Algerian phones are mid-range Android), OTA updates without store review, Tailwind classes shared with an admin web panel. |
| API | **Node.js + Express 5 + Zod** | Same language and types as the app; async errors handled natively; Zod validates every input at the edge. |
| DB | **PostgreSQL 15+** | Price data is relational and analytical (percentiles, grouping sets, range exclusion). Mongo would push all of that into app code. |
| Jobs | **BullMQ on Redis** | Cron scheduling with `tz: Africa/Algiers`, retries/backoff for flaky sources, one queue for ingest and one for rollups. |

## 2. System overview

```mermaid
flowchart LR
  subgraph Clients
    APP[Expo app<br/>French / Arabic, RTL]
    ADM[Admin web panel]
  end
  subgraph API[Express API]
    PUB[/v1 public/]
    CROWD[/v1 crowd submissions/]
    ADMIN[/v1/admin/]
  end
  subgraph Workers[BullMQ workers]
    ING[ingest queue]
    MNT[maintenance queue<br/>rollup · partitions]
  end
  subgraph Sources
    CSV[Field agents / bulletins<br/>CSV upload]
    HTML[Retail catalog pages<br/>config-driven scraper]
    FEED[Partner JSON feeds]
  end
  PG[(PostgreSQL)]
  R[(Redis)]

  APP --> PUB & CROWD
  ADM --> ADMIN
  ADMIN -- overrides, moderation, mappings --> PG
  ADMIN -- enqueue --> ING
  CROWD -- guarded insert --> PG
  CSV & HTML & FEED --> ING
  ING -- normalise + guard + dedupe --> PG
  ING -- days touched --> MNT
  MNT -- refresh_price_index --> PG
  PUB -- current_prices --> PG
  ING & MNT --- R
```

## 3. Data model

Full DDL: [`db/schema.sql`](../db/schema.sql). Core relationships:

```mermaid
erDiagram
  users ||--|| user_profiles : has
  users ||--o{ routines : owns
  routines ||--o{ routine_logs : "completed as"
  routines |o--o{ routines : "stacked after"
  users ||--o{ grocery_lists : plans
  grocery_lists ||--o{ grocery_list_items : contains
  products ||--o{ grocery_list_items : ""
  wilayas ||--o{ user_profiles : "lives in"
  wilayas ||--o{ markets : ""
  product_categories ||--o{ products : ""
  products |o--o{ products : "brand variant of"
  products ||--|| nutrition_facts : ""
  products ||--o{ product_reviews : "rated (e.g. tuna brands)"
  products ||--o{ price_observations : "priced by"
  markets |o--o{ price_observations : "seen at"
  price_sources ||--o{ price_observations : "reported by"
  price_sources ||--o{ product_source_mappings : "SKU -> product"
  price_sources ||--o{ ingest_runs : ""
  users |o--o{ price_observations : "submitted"
  price_observations ||--o{ price_votes : "confirmed by"
  products ||--o{ price_overrides : "pinned by admin"
  products ||--o{ price_index_daily : "rolled up"
```

### Price data in three layers

1. **`price_observations`**: append-only raw facts, partitioned monthly. Each row keeps what was seen (`raw_price_dzd` for `raw_quantity`) and the normalised `unit_price_dzd` per the product's base unit (kg / L / piece / pack). Status runs `pending → accepted | flagged | rejected`. `dedupe_hash` makes every ingest re-runnable.
2. **`price_index_daily`**: a rolling 7-day **median / P25 / P75** per product × day × scope, where scope is wilaya (or national) × market type (or all). One `GROUPING SETS` pass in `refresh_price_index(day)` builds all four scopes. Medians absorb the odd fat-finger that slips through moderation.
3. **`price_overrides`**: admin-pinned prices with a validity `tstzrange`. An exclusion constraint makes overlapping live overrides for the same scope impossible.

**Resolution (`current_prices()` SQL function)**: this is the only place that answers "what does X cost here, now?":

```
live override (most specific: wilaya+market > wilaya > market > national)
  → local index   (same wilaya + market, ≤ 14 days old, ≥ 3 observations)
  → national index (latest)
  → null
is_stale = as_of older than 7 days
```

The mobile list, calculator, crowd guard and review queue all call it, so they can never disagree.

Conventions: money is `NUMERIC(12,2)` DZD (never float); the business day is **Africa/Algiers**. Market types are a text domain rather than an enum so they can appear in immutable index and exclusion expressions.

## 4. API surface

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/v1/products?q=` | — | Fuzzy search over French and Arabic names plus spelling aliases (`oeufs`, `patate`, `بيض`) via `pg_trgm` word similarity |
| GET | `/v1/prices?market=&ids=[&wilaya=]` | — | Resolved current prices with `basis` and `isStale`; national when no wilaya is given (the app no longer sends one); `Cache-Control: max-age=300` |
| GET | `/v1/prices/:id/history?wilaya=&market=&days=` | — | Daily median/P25/P75 series for charts |
| POST | `/v1/prices/observations` | user | Crowd price ("I paid 160 DA for 2 kg"); guarded, rate-limited to 30/day |
| POST | `/v1/prices/observations/:id/vote` | user | Confirm or dispute; 2 independent +1s promote `pending → accepted` |
| POST | `/v1/calculator/basket` | — | Cost + macros + protein per 100 DA for a list |
| POST | `/v1/admin/overrides` | admin | Pin a price for a scope/time window (`replaceExisting` supersedes) |
| GET | `/v1/admin/overrides` | mod | Active overrides |
| POST | `/v1/admin/overrides/:id/revoke` | admin | Soft-revoke (audit trail kept) |
| GET | `/v1/admin/review-queue` | mod | Flagged/pending prices next to their reference price |
| POST | `/v1/admin/observations/:id/decision` | mod | Accept/reject; adjusts submitter reputation; re-rolls that day |
| POST | `/v1/admin/ingest/:slug/run` | admin | Trigger a pull source now |
| POST | `/v1/admin/ingest/:slug/upload` | admin | Upload a CSV (`text/csv`) for a push source |
| GET | `/v1/admin/ingest/runs` · `/unmatched` | mod | Run history; unknown SKUs waiting for mapping |
| POST | `/v1/admin/ingest/mappings` | admin | Map a source SKU to a product (with `unitFactor`, e.g. 500 g → 0.5) |
| POST | `/v1/admin/index/recompute` | admin | Rebuild index for given days |
| *next* | `/v1/me/routines`, `/v1/me/today`, `/v1/me/logs`, `/v1/me/grocery-lists` | user | Routine CRUD, today's stacked agenda, hydration/workout logging |

## 5. Ingestion & override pipeline

```mermaid
sequenceDiagram
  participant S as Scheduler (cron, Africa/Algiers)
  participant W as Ingest worker
  participant A as Adapter (csv / html / feed)
  participant DB as Postgres
  S->>W: ingest {sourceSlug}
  W->>DB: INSERT ingest_runs
  W->>A: fetch(config)
  loop each RawPriceRecord
    W->>DB: lookup product_source_mappings
    alt unmapped
      W->>DB: UPSERT ingest_unmatched (admin queue)
    else mapped
      W->>W: unit price = price / (qty × unit_factor)
      W->>DB: current_prices() baseline
      W->>W: assessPrice → accepted / flagged / rejected
      W->>DB: INSERT … ON CONFLICT (dedupe_hash, observed_at) DO NOTHING
    end
  end
  W->>DB: UPDATE ingest_runs (counts)
  W->>S: enqueue rollup(days touched)
```

**Adding a source is a DB row, not a deploy.** A `price_sources.config` names the adapter (`csv`, `html`) plus its settings (cron, URLs, CSS selectors, wilaya, market type). Undated scraped prices are stamped at noon Algiers on the run day, so a same-day re-run hits the dedupe key.

**Price guard** (`services/priceGuard.ts`), applied to crowd and scraped data alike:
- More than 3× away from the reference price → **rejected**. In practice this is a unit error: per-500 g typed as per-kg, or *centimes* typed instead of dinars (people often quote prices in centimes, so the app asks for DA explicitly and this guard catches ×100 slips).
- Outside P25/P75 ± 2·IQR (IQR floored at 10 % of the median) → **flagged** for a moderator. It might be a real spike (Ramadan, Aïd, a supply shock), so a human decides.
- Otherwise accepted if trust ≥ 0.4. Crowd trust = source base trust + reputation/1000, clamped to [0.1, 0.9].

**Daily manual overrides** for regulated prices (bread, sachet milk, oil, semolina caps), a broken scraper, or a known shock: `POST /v1/admin/overrides`. These are read live by `current_prices()`, take effect on the next request, are scoped (national → wilaya → market type), are time-boxed, and are never deleted, only ended or revoked.

**Scheduling**: per-source crons; an hourly today-only rollup so morning souk prices show up by noon; a full nightly rollup at 02:30 (yesterday and today); and next-month partition creation on the 20th.

### Where the data realistically comes from

Few Algerian retailers publish complete online catalogs, so plan for the mix below and don't expect scraping alone to cover it:
1. **Crowd submissions** with receipt or price-tag photos. Bought items in a grocery list can be logged back as observations (`grocery_list_items.actual_price_dzd`) for free.
2. **Field agents / partners** sending a weekly CSV for the biggest souks per wilaya. This has high trust and anchors the index.
3. **Official reference prices** for regulated goods, entered as overrides, citing the decree in `reason`.
4. **Scrapers** only where terms allow or with written permission (the adapter honours `robots.txt` and rate-limits itself). Prefer partner feeds.

## 6. Routines, habit stacking & hydration

- `routines.anchor` = `clock | prayer | after_routine | wake` with `offset_minutes`. For example: "Gym 30 min after Asr", "Water 500 ml after Fajr", "Protein shake after Gym". The `/v1/me/today` endpoint expands anchors into a timeline for the user's day.
- **Prayer times** are computed on-device (e.g. the `adhan` library) from the wilaya's coordinates. Configure the angles to match the Ministry of Religious Affairs timetable and verify against the official calendar.
- **Ramadan mode** per routine (`after_iftar`, `before_suhoor`, `paused`) moves gym and hydration windows without the user rebuilding their routine.
- **Hydration target**: `35 ml × weight_kg`, plus 500–1000 ml when the day's max temperature passes 30 °C / 38 °C (fetch the forecast from a free weather API by wilaya coordinates), plus ~500 ml per training hour. `wilayas.climate = 'saharan'` raises the baseline. Logs are many small rows in `routine_logs` (one per glass/bottle).

## 7. Localisation

- The app ships 9 languages (en, fr, ar, de, es, ru, ja, zh, tr); the backend stores French and Arabic names (`locale_code` is `fr | ar`), other languages are bundled in the app. Products carry `name_fr`, `name_ar` and `aliases` for spelling variants (`oeufs`, `pommes de terre`, `تونة`).
- RTL is applied per component (row direction + logical text alignment via the `Txt` component), so the language toggle is instant and behaves the same on native and web. Prices use Western digits with a narrow no-break space (`1 250 DA` / `1 250 د.ج`). The backend parser also accepts Arabic-Indic digits and both decimal styles.
- One font, Cairo, covers both Latin and Arabic script.
- Wilaya codes are data, not a hard-coded list of 58, because the administrative map has changed and can change again.

## 8. Operational notes

- **Offline-first app**: cache the last `/v1/prices` response and the basket locally; souks often have weak signal. Queue crowd submissions and retry later; the dedupe hash makes retries safe.
- **Auth**: phone OTP (SMS) as the primary sign-in; JWT with `role` for admin/mod.
- **Partitions**: create them ahead of time (worker job or `pg_partman`). Rows landing in `price_observations_default` block creation of a partition for that range, so watch its row count.
- **Scale path**: when the index grows, move `price_index_daily` reads behind Redis keyed by `(wilaya, market)` and invalidate on override writes. Switch the median to a trust-weighted median once enough reputation data exists.

## 9. Suggested build order

1. Schema + seed, `GET /prices`, the calculator screen on live data.
2. Crowd submission + review queue + overrides (the minimum to make the index real).
3. CSV field-agent ingest, then the routine dashboard (hydration + gym anchors).
4. Price-history charts and price alerts ("chicken < 400 DA/kg in Alger"), Ramadan mode, partner feeds.
