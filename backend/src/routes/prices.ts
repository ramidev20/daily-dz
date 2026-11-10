import { createHash } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { pool, toDzd } from '../db.js';
import { algiersDay } from '../lib/locale.js';
import { requireAuth } from '../middleware/auth.js';
import { assessPrice, crowdTrust, getBaseline } from '../services/priceGuard.js';
import { MARKET_KINDS, MARKET_SCOPES } from '../services/types.js';
import { maintenanceQueue } from '../jobs/queues.js';

export const prices = Router();

const wilaya = z.coerce.number().int().positive();
const ids = z.string().optional().transform((v) => (v ? v.split(',').map(Number).filter(Number.isInteger) : null));

/** GET /v1/products?q=patate — fuzzy search across French / Arabic names and aliases */
prices.get('/products', async (req, res) => {
  const q = z.string().trim().max(60).optional().parse(req.query.q);
  const { rows } = await pool.query(
    `SELECT p.id, p.slug, p.name_fr, p.name_ar, p.base_unit, p.grams_per_unit, p.is_regulated,
            n.kcal_100g, n.protein_100g, n.carbs_100g, n.fat_100g
     FROM products p LEFT JOIN nutrition_facts n ON n.product_id = p.id
     WHERE p.active AND ($1::text IS NULL OR lower($1) <% p.search_text OR p.search_text ILIKE '%' || lower($1) || '%')
     ORDER BY CASE WHEN $1::text IS NULL THEN 0 ELSE 1 - word_similarity(lower($1), p.search_text) END, p.is_staple DESC, p.name_fr
     LIMIT 50`, [q || null]);
  res.json(rows);
});

/** GET /v1/prices?market=souk[&wilaya=16][&ids=1,2,3] — resolved current prices (national when no wilaya) */
prices.get('/prices', async (req, res) => {
  const p = z.object({ wilaya: wilaya.optional(), market: z.enum(MARKET_SCOPES).default('all'), ids }).parse(req.query);
  const { rows } = await pool.query(
    `SELECT cp.*, p.slug, p.base_unit FROM current_prices($1::smallint, $2, $3::bigint[]) cp
     JOIN products p ON p.id = cp.product_id`, [p.wilaya ?? null, p.market, p.ids]);
  res.set('Cache-Control', 'public, max-age=300'); // CDN-friendly: prices move daily, not by the second
  res.json(rows.map((r) => ({
    productId: Number(r.product_id), slug: r.slug, unit: r.base_unit,
    priceDzd: toDzd(r.price_dzd), p25Dzd: toDzd(r.p25_dzd), p75Dzd: toDzd(r.p75_dzd),
    nObs: r.n_obs, basis: r.basis, asOf: r.as_of, isStale: r.is_stale,
  })));
});

/** GET /v1/prices/:productId/history?wilaya=16&market=all&days=90 — chart data */
prices.get('/prices/:productId/history', async (req, res) => {
  const p = z.object({
    productId: z.coerce.number().int(),
    wilaya: wilaya.optional(),
    market: z.enum(MARKET_SCOPES).default('all'),
    days: z.coerce.number().int().min(7).max(730).default(90),
  }).parse({ ...req.query, ...req.params });
  const { rows } = await pool.query(
    `SELECT day, median_dzd, p25_dzd, p75_dzd, n_obs FROM price_index_daily
     WHERE product_id = $1 AND wilaya_code IS NOT DISTINCT FROM $2 AND market_scope = $3 AND day > current_date - $4::int
     ORDER BY day`, [p.productId, p.wilaya ?? null, p.market, p.days]);
  res.json(rows);
});

/** POST /v1/prices/observations — crowd submission ("I paid X for Y") */
const Observation = z.object({
  productId: z.number().int(),
  wilayaCode: z.number().int(),
  marketType: z.enum(MARKET_KINDS),
  marketId: z.number().int().optional(),
  priceDzd: z.number().positive().max(1_000_000),
  quantity: z.number().positive().max(1000),           // in the product's base unit
  observedAt: z.coerce.date().default(() => new Date()),
  photoUrl: z.string().url().optional(),
});

prices.post('/prices/observations', requireAuth, async (req, res) => {
  const o = Observation.parse(req.body);
  const now = Date.now();
  if (o.observedAt.getTime() > now + 5 * 60_000 || o.observedAt.getTime() < now - 7 * 86_400_000) {
    return res.status(422).json({ error: 'observed_at_out_of_range' });
  }
  const userId = req.user!.id;
  const { rows: [ctx] } = await pool.query(
    `SELECT (SELECT base_trust FROM price_sources WHERE slug = 'crowd') AS base_trust,
            (SELECT id FROM price_sources WHERE slug = 'crowd') AS source_id,
            COALESCE((SELECT reputation FROM user_profiles WHERE user_id = $1), 0) AS reputation,
            (SELECT count(*) FROM price_observations WHERE submitted_by = $1 AND created_at > now() - interval '1 day') AS today_count`,
    [userId]);
  if (Number(ctx.today_count) >= 30) return res.status(429).json({ error: 'daily_limit' });

  const unitPrice = Math.round((o.priceDzd / o.quantity) * 100) / 100;
  const trust = crowdTrust(Number(ctx.base_trust), Number(ctx.reputation));
  const verdict = assessPrice(unitPrice, await getBaseline(pool, o.productId, o.wilayaCode, o.marketType), trust);
  const hour = o.observedAt.toISOString().slice(0, 13);
  const hash = createHash('sha256').update([userId, o.productId, o.wilayaCode, o.marketType, unitPrice, hour].join('|')).digest('hex');

  const { rows: [row] } = await pool.query(
    `INSERT INTO price_observations
       (product_id, market_id, wilaya_code, market_type, source_id, submitted_by, raw_price_dzd, raw_quantity,
        unit_price_dzd, observed_at, status, status_reason, trust_weight, photo_url, dedupe_hash)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
     ON CONFLICT (dedupe_hash, observed_at) DO NOTHING
     RETURNING id, observed_at`,
    [o.productId, o.marketId ?? null, o.wilayaCode, o.marketType, ctx.source_id, userId, o.priceDzd, o.quantity,
     unitPrice, o.observedAt, verdict.status, verdict.reason, trust, o.photoUrl ?? null, hash]);
  if (!row) return res.status(200).json({ duplicate: true });
  if (verdict.status === 'accepted') {
    await maintenanceQueue.add('rollup', { kind: 'rollup', days: [algiersDay(o.observedAt)] }, { jobId: `rollup-${algiersDay(o.observedAt)}-${Math.floor(now / 600_000)}` });
  }
  // `rejected` is reported back so the UI can ask "per kg or per piece? dinars or centimes?"
  res.status(201).json({ id: Number(row.id), observedAt: row.observed_at, status: verdict.status, reason: verdict.reason, unitPriceDzd: unitPrice });
});

/** POST /v1/prices/observations/:id/vote { observedAt, vote: 1 | -1 } */
prices.post('/prices/observations/:id/vote', requireAuth, async (req, res) => {
  const v = z.object({ id: z.coerce.number().int(), observedAt: z.coerce.date(), vote: z.union([z.literal(1), z.literal(-1)]) })
    .parse({ ...req.body, id: req.params.id });
  await pool.query(
    `INSERT INTO price_votes (observation_id, observed_at, user_id, vote) VALUES ($1,$2,$3,$4)
     ON CONFLICT (observation_id, observed_at, user_id) DO UPDATE SET vote = EXCLUDED.vote`,
    [v.id, v.observedAt, req.user!.id, v.vote]);
  // Two independent confirmations promote a pending crowd price; a moderator still owns 'flagged'.
  const promoted = await pool.query(
    `UPDATE price_observations o SET status = 'accepted', status_reason = 'crowd_confirmed'
     WHERE o.id = $1 AND o.observed_at = $2 AND o.status = 'pending'
       AND (SELECT count(*) FROM price_votes v WHERE v.observation_id = o.id AND v.observed_at = o.observed_at
            AND v.vote = 1 AND v.user_id IS DISTINCT FROM o.submitted_by) >= 2`, [v.id, v.observedAt]);
  if (promoted.rowCount) await maintenanceQueue.add('rollup', { kind: 'rollup', days: [algiersDay(v.observedAt)] });
  res.status(204).end();
});
