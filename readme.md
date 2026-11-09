# DZ-Routine & Utility Tracker

Daily routines (gym, hydration, tasks) + an Algerian grocery price index in DZD (souk vs. supermarket, per wilaya) + a budget/macro calculator and meal-prep planner. Bilingual French / Arabic.

| Path | What |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System design, ERD, API, ingestion & override pipeline |
| [`db/schema.sql`](db/schema.sql) | PostgreSQL 15+ schema, `current_prices()` resolver, `refresh_price_index()` rollup |
| [`db/seed.sql`](db/seed.sql) | Wilayas sample, staples, nutrition, price sources |
| [`backend/`](backend/) | Express 5 + Zod API, BullMQ ingest/rollup workers, CSV & HTML adapters |
| [`mobile/`](mobile/) | Expo Router app: Today, Prices, Basket, Nutrition, Profile tabs + product, report, routine screens |

## Run locally

```bash
# Postgres 15+ and Redis running
cd backend && cp .env.example .env && npm install
npm run db:migrate && npm run db:seed
npm run dev        # API on :3000
npm run worker     # schedulers, ingest, rollups
```

Mobile setup: see [`mobile/README.md`](mobile/README.md).
