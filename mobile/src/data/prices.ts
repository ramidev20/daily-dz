import { useCallback } from 'react';
import { create } from 'zustand';
import { PRODUCTS, PRODUCT_BY_ID } from './catalog';
import type { Market, MyPrices, PricePoint, PriceQuote, Product } from './types';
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
const roundPrice = (n: number) => (n >= 100 ? Math.round(n / 5) * 5 : Math.round(n));

const historyCache = new Map<string, PricePoint[]>();

/** 60 days of fictional prices ending today at the product's demo price. */
export function demoHistory(product: Product, market: Market, days = 60): PricePoint[] {
  const base = product.demo[market] ?? product.demo[market === 'souk' ? 'supermarket' : 'souk'];
  if (base === null) return [];
  const key = `${product.id}:${market}:${days}:${dayKey()}`;
  const hit = historyCache.get(key);
  if (hit) return hit;
  const rand = rng(hash(product.id + market));
  const out: PricePoint[] = [];
  let price = base;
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

type LiveEntry = Partial<Record<Market, PriceQuote>> & { productId?: number };

interface PriceState {
  status: 'demo' | 'loading' | 'live' | 'error';
  live: Record<string, LiveEntry>;
  load: (wilaya: number) => Promise<void>;
}

type ApiPrice = { productId: number; slug: string; priceDzd: number | null; basis: PriceQuote['basis']; isStale: boolean };

export const usePrices = create<PriceState>((set) => ({
  status: API_URL ? 'loading' : 'demo',
  live: {},
  async load(wilaya) {
    if (!API_URL) return;
    set({ status: 'loading' });
    try {
      const get = async (m: Market) => {
        const r = await fetch(`${API_URL.replace(/\/$/, '')}/v1/prices?wilaya=${wilaya}&market=${m}`);
        if (!r.ok) throw new Error(String(r.status));
        return (await r.json()) as ApiPrice[];
      };
      const [souk, sup] = await Promise.all([get('souk'), get('supermarket')]);
      const live: Record<string, LiveEntry> = {};
      for (const [m, rows] of [['souk', souk], ['supermarket', sup]] as const) {
        for (const r of rows) {
          const e = (live[r.slug] ??= { productId: r.productId });
          if (r.priceDzd !== null) e[m] = { dzd: r.priceDzd, basis: r.basis, stale: r.isStale };
        }
      }
      set({ live, status: 'live' });
    } catch (e) {
      console.warn('price API unavailable, using demo data', e);
      set({ status: 'error', live: {} });
    }
  },
}));

/** Market price only (live API → demo), ignoring the user's own prices. */
export function marketQuote(product: Product, market: Market, live: Record<string, LiveEntry>): PriceQuote | null {
  const l = live[product.id]?.[market];
  if (l) return l;
  const d = product.demo[market];
  return d === null ? null : { dzd: d, basis: 'demo' };
}

/**
 * Current price in a market. Priority: the user's own price → live API → demo.
 * Falls back to the other market (flagged) before giving up.
 */
export function quoteFor(
  product: Product, market: Market, live: Record<string, LiveEntry>, mine: MyPrices = {},
): { quote: PriceQuote | null; fallback: boolean } {
  const own = (m: Market): PriceQuote | null => {
    const v = mine[product.id]?.[m];
    return v ? { dzd: v, basis: 'manual' } : marketQuote(product, m, live);
  };
  const here = own(market);
  if (here) return { quote: here, fallback: false };
  const there = own(market === 'souk' ? 'supermarket' : 'souk');
  return there ? { quote: there, fallback: true } : { quote: null, fallback: false };
}

/** Price lookup bound to the current live snapshot and the user's own prices. */
export function usePriceOf() {
  const live = usePrices((s) => s.live);
  const mine = useApp((s) => s.myPrices);
  return useCallback((id: string, market: Market) => {
    const prod = PRODUCT_BY_ID[id];
    return prod ? quoteFor(prod, market, live, mine) : { quote: null, fallback: false };
  }, [live, mine]);
}

export { PRODUCTS };
