# DZ-Routine & Utility Tracker

Daily routines (Quran, gym, hydration, tasks), a grocery price index (market vs. supermarket), bills, a monthly budget with expense tracking, and a macro calculator with meal-prep recipes. 9 languages, 30 currencies.

| Path | What |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System design, ERD, API, ingestion & override pipeline |
| [`db/schema.sql`](db/schema.sql) | PostgreSQL 15+ schema, `current_prices()` resolver, `refresh_price_index()` rollup |
| [`db/seed.sql`](db/seed.sql) | Wilayas sample, staples, nutrition, price sources |
| [`backend/`](backend/) | Express 5 + Zod API, BullMQ ingest/rollup workers, CSV & HTML adapters |
| [`mobile/`](mobile/) | Expo Router app: Today, Prices, Basket, Budget, Nutrition, Profile tabs + bills, product, expense, currency, language screens |

## Run locally

```bash
# Postgres 15+ and Redis running
cd backend && cp .env.example .env && npm install
npm run db:migrate && npm run db:seed
npm run dev        # API on :3000
npm run worker     # schedulers, ingest, rollups
```

Mobile setup: see [`mobile/README.md`](mobile/README.md).
