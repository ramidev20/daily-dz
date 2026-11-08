import type { Queryable } from './types.js';

export interface Baseline { median: number; p25: number | null; p75: number | null; basis: string }
export interface Verdict { status: 'accepted' | 'pending' | 'flagged' | 'rejected'; reason: string | null }

/** Current resolved price for one product/scope, used as the reference for new observations. */
export async function getBaseline(
  db: Queryable, productId: number, wilaya: number, market: string,
): Promise<Baseline | null> {
  const { rows } = await db.query(
    `SELECT price_dzd, p25_dzd, p75_dzd, basis FROM current_prices($1::smallint, $2, ARRAY[$3::bigint])`,
    [wilaya, market, productId],
  );
  const r = rows[0];
  if (!r || r.price_dzd === null) return null;
  return {
    median: Number(r.price_dzd),
    p25: r.p25_dzd === null ? null : Number(r.p25_dzd),
    p75: r.p75_dzd === null ? null : Number(r.p75_dzd),
    basis: r.basis,
  };
}

/**
 * Decide what to do with an incoming unit price.
 * - ×3 away from the reference → rejected: almost always a unit error
 *   (price per 500 g entered as per kg, or centimes typed instead of dinars).
 * - Outside a widened IQR fence → flagged for moderation (could be a genuine spike, e.g. Ramadan).
 * - Inside → accepted if the source/user is trusted enough, else pending.
 */
export function assessPrice(unitPrice: number, baseline: Baseline | null, trust: number): Verdict {
  if (!baseline) {
    return trust >= 0.8 ? { status: 'accepted', reason: 'no_baseline' } : { status: 'pending', reason: 'no_baseline' };
  }
  const { median } = baseline;
  if (unitPrice > median * 3 || unitPrice < median / 3) return { status: 'rejected', reason: 'ratio_guard' };

  // Overrides carry no spread: assume ±15 %. Floor the IQR at 10 % of the median so a quiet,
  // tightly-clustered market doesn't flag every small move.
  const p25 = baseline.p25 ?? median * 0.85;
  const p75 = baseline.p75 ?? median * 1.15;
  const iqr = Math.max(p75 - p25, median * 0.1);
  const k = 2; // looser than Tukey's 1.5: Algerian prices legitimately swing hard week to week
  if (unitPrice < p25 - k * iqr || unitPrice > p75 + k * iqr) return { status: 'flagged', reason: 'iqr_outlier' };

  return trust >= 0.4 ? { status: 'accepted', reason: null } : { status: 'pending', reason: 'low_trust' };
}

/** Crowd trust grows with reputation, capped so no single user is fully trusted. */
export const crowdTrust = (baseTrust: number, reputation: number) =>
  Math.min(0.9, Math.max(0.1, baseTrust + reputation / 1000));
