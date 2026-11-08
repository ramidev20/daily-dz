import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import { parseDzd } from '../../lib/locale.js';
import { MARKET_KINDS } from '../../services/types.js';
import type { SourceAdapter } from '../types.js';

/**
 * Push-style adapter for field-agent sheets, transcribed official bulletins or
 * partner exports. Expected header:
 *   external_ref,name,price_dzd,quantity,wilaya_code,market_type,observed_at
 * price_dzd accepts local formats ("1 250,00 DA"); observed_at is ISO-8601 and optional.
 */
const Row = z.object({
  external_ref: z.string().min(1),
  name: z.string().min(1),
  price_dzd: z.string().transform((v, ctx) => parseDzd(v) ?? (ctx.addIssue({ code: 'custom', message: 'bad price' }), z.NEVER)),
  quantity: z.coerce.number().positive().default(1),
  wilaya_code: z.coerce.number().int().positive(),
  market_type: z.enum(MARKET_KINDS),
  observed_at: z.string().optional().transform((v) => (v ? new Date(v) : undefined)),
});

export const csvAdapter: SourceAdapter = {
  name: 'csv',
  async *fetch({ input }) {
    if (!input) throw new Error('csv adapter needs an uploaded file');
    const rows: Record<string, string>[] = parse(input, { columns: true, skip_empty_lines: true, trim: true, bom: true });
    for (const [i, raw] of rows.entries()) {
      const r = Row.safeParse(raw);
      if (!r.success) throw new Error(`CSV line ${i + 2}: ${r.error.issues.map((x) => `${x.path.join('.')}: ${x.message}`).join('; ')}`);
      yield {
        externalRef: r.data.external_ref,
        rawName: r.data.name,
        priceDzd: r.data.price_dzd,
        quantity: r.data.quantity,
        wilayaCode: r.data.wilaya_code,
        marketType: r.data.market_type,
        observedAt: r.data.observed_at,
      };
    }
  },
};
