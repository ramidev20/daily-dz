import { createHash } from 'node:crypto';
import { pool } from '../db.js';
import { algiersDay, algiersNoon } from '../lib/locale.js';
import { assessPrice, getBaseline, type Baseline } from '../services/priceGuard.js';
import { csvAdapter } from './adapters/csv.js';
import { htmlCatalogAdapter } from './adapters/htmlCatalog.js';
import type { SourceAdapter, SourceRow } from './types.js';

const ADAPTERS: Record<string, SourceAdapter> = {
  [csvAdapter.name]: csvAdapter,
  [htmlCatalogAdapter.name]: htmlCatalogAdapter,
};

export interface IngestSummary {
  runId: number; seen: number; inserted: number; flagged: number; unmatched: number; daysTouched: string[];
}

/**
 * fetch → map to canonical product → normalise to base-unit price → guard against the
 * current baseline → idempotent insert. Unknown SKUs go to ingest_unmatched for an admin
 * to map once; the next run picks them up automatically.
 */
export async function runIngest(
  sourceSlug: string, opts: { input?: string; triggeredBy?: string; signal?: AbortSignal } = {},
): Promise<IngestSummary> {
  const { rows: [source] } = await pool.query<SourceRow>(
    `SELECT id, slug, kind, base_trust, config FROM price_sources WHERE slug = $1 AND active`, [sourceSlug]);
  if (!source) throw new Error(`unknown or inactive source: ${sourceSlug}`);
  const adapter = ADAPTERS[String(source.config.adapter ?? '')];
  if (!adapter) throw new Error(`source ${sourceSlug} has no valid config.adapter`);

  const { rows: [run] } = await pool.query<{ id: number }>(
    `INSERT INTO ingest_runs (source_id, triggered_by) VALUES ($1, $2) RETURNING id`, [source.id, opts.triggeredBy ?? null]);
  const s: IngestSummary = { runId: run!.id, seen: 0, inserted: 0, flagged: 0, unmatched: 0, daysTouched: [] };
  const days = new Set<string>();
  const trust = Number(source.base_trust);
  const today = algiersDay();
  const mappings = new Map<string, { product_id: number; unit_factor: number } | null>();
  const baselines = new Map<string, Baseline | null>();

  try {
    for await (const rec of adapter.fetch({ source, input: opts.input, signal: opts.signal })) {
      s.seen++;
      if (!mappings.has(rec.externalRef)) {
        const { rows } = await pool.query(
          `SELECT product_id, unit_factor FROM product_source_mappings WHERE source_id = $1 AND external_ref = $2`,
          [source.id, rec.externalRef]);
        mappings.set(rec.externalRef, rows[0] ? { product_id: Number(rows[0].product_id), unit_factor: Number(rows[0].unit_factor) } : null);
      }
      const map = mappings.get(rec.externalRef);
      if (!map) {
        s.unmatched++;
        await pool.query(
          `INSERT INTO ingest_unmatched (source_id, external_ref, raw_name, sample) VALUES ($1, $2, $3, $4)
           ON CONFLICT (source_id, external_ref)
           DO UPDATE SET seen_count = ingest_unmatched.seen_count + 1, last_seen = now(), sample = EXCLUDED.sample`,
          [source.id, rec.externalRef, rec.rawName, JSON.stringify(rec)]);
        continue;
      }

      const unitPrice = Math.round((rec.priceDzd / (rec.quantity * map.unit_factor)) * 100) / 100;
      const bKey = `${map.product_id}:${rec.wilayaCode}:${rec.marketType}`;
      if (!baselines.has(bKey)) baselines.set(bKey, await getBaseline(pool, map.product_id, rec.wilayaCode, rec.marketType));
      const verdict = assessPrice(unitPrice, baselines.get(bKey)!, trust);

      const observedAt = rec.observedAt ?? algiersNoon(today);
      const day = algiersDay(observedAt);
      const hash = createHash('sha256')
        .update([source.slug, rec.externalRef, rec.wilayaCode, rec.marketType, rec.priceDzd, day].join('|'))
        .digest('hex');

      const ins = await pool.query(
        `INSERT INTO price_observations
           (product_id, wilaya_code, market_type, source_id, ingest_run_id, raw_price_dzd, raw_quantity,
            unit_price_dzd, observed_at, status, status_reason, trust_weight, dedupe_hash)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (dedupe_hash, observed_at) DO NOTHING`,
        [map.product_id, rec.wilayaCode, rec.marketType, source.id, s.runId, rec.priceDzd,
         rec.quantity * map.unit_factor, unitPrice, observedAt, verdict.status, verdict.reason, trust, hash]);
      if (ins.rowCount) {
        s.inserted++;
        if (verdict.status === 'flagged') s.flagged++;
        if (verdict.status === 'accepted') days.add(day);
      }
    }
    s.daysTouched = [...days];
    await pool.query(
      `UPDATE ingest_runs SET status='succeeded', finished_at=now(), n_seen=$2, n_inserted=$3, n_flagged=$4, n_unmatched=$5 WHERE id=$1`,
      [s.runId, s.seen, s.inserted, s.flagged, s.unmatched]);
    await pool.query(`UPDATE price_sources SET last_run_at = now() WHERE id = $1`, [source.id]);
    return s;
  } catch (e) {
    await pool.query(`UPDATE ingest_runs SET status='failed', finished_at=now(), n_seen=$2, error=$3 WHERE id=$1`,
      [s.runId, s.seen, (e as Error).message]);
    throw e;
  }
}
