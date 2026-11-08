import type { QueryResult } from 'pg';

/** Anything with pg's query(): the pool or a transaction client. */
export interface Queryable {
  query(text: string, values?: unknown[]): Promise<QueryResult>;
}

export const MARKET_KINDS = ['souk', 'supermarket', 'hanout', 'wholesale', 'online'] as const;
export const MARKET_SCOPES = ['all', ...MARKET_KINDS] as const;
export type MarketKind = (typeof MARKET_KINDS)[number];
