import { Router } from 'express';
import express from 'express';
import { z } from 'zod';
import { pool, withTx } from '../db.js';
import { algiersDay } from '../lib/locale.js';
import { requireRole } from '../middleware/auth.js';
import { ingestQueue, maintenanceQueue } from '../jobs/queues.js';
import { MARKET_SCOPES } from '../services/types.js';

export const admin = Router();

// ---------------------------------------------------------------------------
// Overrides — the "daily manual override" lever. Read live by current_prices(),
// so they take effect on the next request; no rollup needed.
// ---------------------------------------------------------------------------
const OverrideBody = z.object({
  productId: z.number().int(),
  wilayaCode: z.number().int().nullable().default(null),   // null = national
  marketScope: z.enum(MARKET_SCOPES).default('all'),
  priceDzd: z.number().positive(),
  validFrom: z.coerce.date().default(() => new Date()),
  validTo: z.coerce.date().nullable().default(null),         // null = until revoked
  reason: z.string().min(5),                                 // e.g. legal reference for a capped price
  replaceExisting: z.boolean().default(false),
});

admin.post('/overrides', requireRole('admin'), async (req, res) => {
  const b = OverrideBody.parse(req.body);
  if (b.validTo && b.validTo <= b.validFrom) return res.status(422).json({ error: 'empty_range' });
  try {
    const row = await withTx(async (c) => {
      if (b.replaceExisting) {
        // The new override supersedes from validFrom onward: end earlier-starting ones at validFrom
        // (kept for the audit trail), revoke any that start inside the new window.
        await c.query(
          `UPDATE price_overrides SET valid = tstzrange(lower(valid), $4)
           WHERE product_id = $1 AND COALESCE(wilaya_code, 0) = COALESCE($2::smallint, 0) AND market_scope = $3
             AND revoked_at IS NULL AND valid && tstzrange($4, $5) AND lower(valid) < $4`,
          [b.productId, b.wilayaCode, b.marketScope, b.validFrom, b.validTo]);
        await c.query(
          `UPDATE price_overrides SET revoked_at = now(), revoked_by = $4
           WHERE product_id = $1 AND COALESCE(wilaya_code, 0) = COALESCE($2::smallint, 0) AND market_scope = $3
             AND revoked_at IS NULL AND valid && tstzrange($5, $6)`,
          [b.productId, b.wilayaCode, b.marketScope, req.user!.id, b.validFrom, b.validTo]);
      }
      const { rows } = await c.query(
        `INSERT INTO price_overrides (product_id, wilaya_code, market_scope, price_dzd, valid, reason, created_by)
         VALUES ($1, $2, $3, $4, tstzrange($5, $6), $7, $8) RETURNING *`,
        [b.productId, b.wilayaCode, b.marketScope, b.priceDzd, b.validFrom, b.validTo, b.reason, req.user!.id]);
      return rows[0];
    });
    res.status(201).json(row);
  } catch (e) {
    if ((e as { code?: string }).code === '23P01') {
      return res.status(409).json({ error: 'overlapping_override', hint: 'revoke it or resend with replaceExisting: true' });
    }
    throw e;
  }
});

admin.get('/overrides', requireRole('moderator'), async (req, res) => {
  const active = req.query.active !== 'false';
  const { rows } = await pool.query(
    `SELECT o.*, p.slug FROM price_overrides o JOIN products p ON p.id = o.product_id
     WHERE NOT $1 OR (o.revoked_at IS NULL AND (upper_inf(o.valid) OR upper(o.valid) > now()))
     ORDER BY o.created_at DESC LIMIT 200`, [active]);
  res.json(rows);
});

admin.post('/overrides/:id/revoke', requireRole('admin'), async (req, res) => {
  const { rowCount } = await pool.query(
    `UPDATE price_overrides SET revoked_at = now(), revoked_by = $2 WHERE id = $1 AND revoked_at IS NULL`,
    [Number(req.params.id), req.user!.id]);
  res.status(rowCount ? 204 : 404).end();
});

// ---------------------------------------------------------------------------
// Moderation queue for crowd / scraper prices that tripped the guard
// ---------------------------------------------------------------------------
admin.get('/review-queue', requireRole('moderator'), async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT o.id, o.observed_at, o.status, o.status_reason, o.unit_price_dzd, o.raw_price_dzd, o.raw_quantity,
            o.wilaya_code, o.market_type, o.photo_url, p.slug, s.slug AS source,
            cp.price_dzd AS reference_dzd, cp.basis AS reference_basis
     FROM price_observations o
     JOIN products p ON p.id = o.product_id
     JOIN price_sources s ON s.id = o.source_id
     LEFT JOIN LATERAL current_prices(o.wilaya_code, o.market_type::text::market_scope, ARRAY[o.product_id]) cp ON true
     WHERE o.status IN ('pending', 'flagged') AND o.created_at > now() - interval '14 days'
     ORDER BY (o.status = 'flagged') DESC, o.created_at
     LIMIT 100`);
  res.json(rows);
});

admin.post('/observations/:id/decision', requireRole('moderator'), async (req, res) => {
  const b = z.object({ observedAt: z.coerce.date(), decision: z.enum(['accept', 'reject']) }).parse(req.body);
  const status = b.decision === 'accept' ? 'accepted' : 'rejected';
  const { rows: [obs] } = await pool.query(
    `UPDATE price_observations SET status = $3, status_reason = 'mod:' || $4
     WHERE id = $1 AND observed_at = $2 RETURNING submitted_by`,
    [Number(req.params.id), b.observedAt, status, req.user!.id]);
  if (!obs) return res.status(404).end();
  if (obs.submitted_by) {
    await pool.query(`UPDATE user_profiles SET reputation = reputation + $2 WHERE user_id = $1`,
      [obs.submitted_by, status === 'accepted' ? 5 : -10]);
  }
  await maintenanceQueue.add('rollup', { kind: 'rollup', days: [algiersDay(b.observedAt)] });
  res.status(204).end();
});

// ---------------------------------------------------------------------------
// Ingestion control
// ---------------------------------------------------------------------------
admin.post('/ingest/:slug/run', requireRole('admin'), async (req, res) => {
  const job = await ingestQueue.add('ingest', { sourceSlug: String(req.params.slug), triggeredBy: req.user!.id });
  res.status(202).json({ jobId: job.id });
});

// Field-agent / bulletin CSV upload: POST text/csv body
admin.post('/ingest/:slug/upload', requireRole('admin'), express.text({ type: ['text/csv', 'text/plain'], limit: '5mb' }),
  async (req, res) => {
    if (typeof req.body !== 'string' || !req.body.trim()) return res.status(400).json({ error: 'empty_body' });
    const job = await ingestQueue.add('ingest', { sourceSlug: String(req.params.slug), input: req.body, triggeredBy: req.user!.id });
    res.status(202).json({ jobId: job.id });
  });

admin.get('/ingest/runs', requireRole('moderator'), async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT r.*, s.slug FROM ingest_runs r JOIN price_sources s ON s.id = r.source_id ORDER BY r.started_at DESC LIMIT 100`);
  res.json(rows);
});

admin.get('/ingest/unmatched', requireRole('moderator'), async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT u.*, s.slug AS source FROM ingest_unmatched u JOIN price_sources s ON s.id = u.source_id
     WHERE NOT EXISTS (SELECT 1 FROM product_source_mappings m WHERE m.source_id = u.source_id AND m.external_ref = u.external_ref)
     ORDER BY u.seen_count DESC LIMIT 200`);
  res.json(rows);
});

admin.post('/ingest/mappings', requireRole('admin'), async (req, res) => {
  const b = z.object({
    sourceId: z.number().int(), externalRef: z.string(), productId: z.number().int(), unitFactor: z.number().positive().default(1),
  }).parse(req.body);
  await pool.query(
    `INSERT INTO product_source_mappings (source_id, external_ref, product_id, unit_factor) VALUES ($1,$2,$3,$4)
     ON CONFLICT (source_id, external_ref) DO UPDATE SET product_id = EXCLUDED.product_id, unit_factor = EXCLUDED.unit_factor`,
    [b.sourceId, b.externalRef, b.productId, b.unitFactor]);
  res.status(204).end();
});

admin.post('/index/recompute', requireRole('admin'), async (req, res) => {
  const { days } = z.object({ days: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1).max(31) }).parse(req.body);
  const job = await maintenanceQueue.add('rollup', { kind: 'rollup', days });
  res.status(202).json({ jobId: job.id });
});
