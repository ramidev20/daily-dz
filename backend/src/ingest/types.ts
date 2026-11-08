import type { MarketKind } from '../services/types.js';

/** One price as a source reports it, before mapping/normalisation. */
export interface RawPriceRecord {
  externalRef: string;       // source SKU / slug / stable label
  rawName: string;           // for the admin "unmatched" queue
  priceDzd: number;          // price paid for `quantity` of the source's unit
  quantity: number;          // in the source's unit; × mapping.unit_factor = base units
  wilayaCode: number;
  marketType: MarketKind;
  observedAt?: Date;         // omitted → noon Algiers on the run day (keeps re-runs idempotent)
}

export interface SourceRow {
  id: number;
  slug: string;
  kind: string;
  base_trust: string;
  config: Record<string, unknown>;
}

export interface AdapterContext {
  source: SourceRow;
  /** Uploaded payload for push-style sources (CSV from field agents, partner files). */
  input?: string;
  signal?: AbortSignal;
}

export interface SourceAdapter {
  /** Matches price_sources.config.adapter */
  readonly name: string;
  fetch(ctx: AdapterContext): AsyncIterable<RawPriceRecord>;
}
