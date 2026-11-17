import { useCallback } from 'react';
import { create } from 'zustand';
import { PRODUCTS, PRODUCT_BY_ID } from './catalog';
import type { MyPrices, PricePoint, PriceQuote, Product } from './types';
import { dayKey } from '../lib/date';
import { useApp } from '../store/app';

// ───────────────────── Demo history (deterministic) ─────────────────────
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const roundPrice = (n: number) => (n >= 100 ? Math.round(n / 5) * 5 : Math.round(n));

const historyCache = new Map<string, PricePoint[]>();

/** `days` days of fictional prices ending today at the product's demo price. */
export function demoHistory(product: Product, days = 60): PricePoint[] {
  const key = `${product.id}:${days}:${dayKey()}`;
  const hit = historyCache.get(key);
  if (hit) return hit;
  const rand = rng(hash(product.id));
  const out: PricePoint[] = [];
  let price = product.demo;
  const today = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push({ day: dayKey(d), dzd: roundPrice(price) });
    // walk backwards: undo a mild upward drift plus noise
    const noise = (rand() - 0.5) * 2 * product.volatility;
    price = price / (1 + 0.0007 * Math.sign(product.volatility) + noise);
  }
  out.reverse();
  historyCache.set(key, out);
  return out;
}

export function changePct(series: PricePoint[], lookback: number) {
  if (series.length < 2) return 0;
  const last = series[series.length - 1]!.dzd;
  const prev = series[Math.max(0, series.length - 1 - lookback)]!.dzd;
  return prev ? ((last - prev) / prev) * 100 : 0;
}

// ───────────────────── Live API overlay (optional) ─────────────────────
export const API_URL: string | undefined = process.env.EXPO_PUBLIC_API_URL || undefined;

type LiveEntry = PriceQuote & { productId?: number };

interface PriceState {
  status: 'demo' | 'loading' | 'live' | 'error';
  live: Record<string, LiveEntry>;
  load: () => Promise<void>;
}

type ApiPrice = { productId: number; slug: string; priceDzd: number | null; basis: PriceQuote['basis']; isStale: boolean };

export const usePrices = create<PriceState>((set) => ({
  status: API_URL ? 'loading' : 'demo',
  live: {},
  async load() {
    if (!API_URL) return;
    set({ status: 'loading' });
    try {
      // One unified price per product: the API's all-markets index
      const r = await fetch(`${API_URL.replace(/\/$/, '')}/v1/prices?market=all`);
      if (!r.ok) throw new Error(String(r.status));
      const rows = (await r.json()) as ApiPrice[];
      const live: Record<string, LiveEntry> = {};
      for (const row of rows) {
        if (row.priceDzd !== null) live[row.slug] = { dzd: row.priceDzd, basis: row.basis, stale: row.isStale, productId: row.productId };
      }
      set({ live, status: 'live' });
    } catch (e) {
      console.warn('price API unavailable, using demo data', e);
      set({ status: 'error', live: {} });
    }
  },
}));

/** Reference price (live API → demo), ignoring the user's own price. */
export function marketQuote(product: Product, live: Record<string, LiveEntry>): PriceQuote {
  return live[product.id] ?? { dzd: product.demo, basis: 'demo' };
}

/** Current price. Priority: the user's own price → live API → demo. */
export function quoteFor(product: Product, live: Record<string, LiveEntry>, mine: MyPrices = {}): { quote: PriceQuote } {
  const own = mine[product.id];
  return { quote: own ? { dzd: own, basis: 'manual' } : marketQuote(product, live) };
}

/** Price lookup bound to the current live snapshot and the user's own prices. */
export function usePriceOf() {
  const live = usePrices((s) => s.live);
  const mine = useApp((s) => s.myPrices);
  return useCallback((id: string) => {
    const prod = PRODUCT_BY_ID[id];
    return prod ? quoteFor(prod, live, mine) : { quote: null };
  }, [live, mine]);
}

export { PRODUCTS };
