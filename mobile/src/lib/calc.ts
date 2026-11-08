import { PRODUCT_BY_ID } from '../data/catalog';
import type { Activity, Goal, Macros, Market, PriceQuote, Product, Profile } from '../data/types';
import type { Wilaya } from '../data/catalog';
import { isHotSeason } from './date';

export const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export type PriceOf = (id: string, market: Market) => { quote: PriceQuote | null; fallback: boolean };

export function macrosOf(product: Product, qty: number): Macros {
  const f = (qty * product.gramsPerUnit) / 100;
  return {
    kcal: product.per100g.kcal * f,
    protein: product.per100g.protein * f,
    carbs: product.per100g.carbs * f,
    fat: product.per100g.fat * f,
  };
}

export interface Totals extends Macros { cost: number; unpriced: number; items: number }

/** Cost + macros of { productId: qty } priced in `market`. */
export function totalsOf(items: Record<string, number>, market: Market, priceOf: PriceOf): Totals {
  const t: Totals = { cost: 0, kcal: 0, protein: 0, carbs: 0, fat: 0, unpriced: 0, items: 0 };
  for (const [id, qty] of Object.entries(items)) {
    const prod = PRODUCT_BY_ID[id];
    if (!prod || qty <= 0) continue;
    const m = macrosOf(prod, qty);
    const { quote } = priceOf(id, market);
    t.cost += quote ? quote.dzd * qty : 0;
    if (!quote) t.unpriced++;
    t.kcal += m.kcal; t.protein += m.protein; t.carbs += m.carbs; t.fat += m.fat; t.items++;
  }
  t.cost = round(t.cost);
  return t;
}

/** Share of calories coming from protein. */
export const proteinShare = (p: Product) => (p.per100g.kcal ? (p.per100g.protein * 4) / p.per100g.kcal : 0);

/**
 * Grams of protein per 100 DZD. Only for protein-dense foods (≥ 20 % kcal from protein):
 * otherwise cheap starches like semolina or bread "win" without helping a training plan.
 */
export function proteinValue(products: Product[], market: Market, priceOf: PriceOf) {
  return products
    .filter((p) => proteinShare(p) >= 0.2)
    .map((p) => {
      const { quote } = priceOf(p.id, market);
      const perUnit = (p.per100g.protein * p.gramsPerUnit) / 100;
      return { product: p, value: quote ? (perUnit / quote.dzd) * 100 : 0 };
    })
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
}

// ───────────────────── Targets ─────────────────────
const ACTIVITY: Record<Activity, number> = { low: 1.2, moderate: 1.55, high: 1.725, athlete: 1.9 };
const GOAL_KCAL: Record<Goal, number> = { cut: 0.85, maintain: 1, bulk: 1.1 };
const PROTEIN_PER_KG: Record<Goal, number> = { cut: 2.0, maintain: 1.6, bulk: 1.8 };

/** Mifflin–St Jeor BMR × activity, adjusted for goal. Protein by body weight, fat 0.9 g/kg, carbs = rest. */
export function macroTargets(p: Profile): Macros {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'm' ? 5 : -161);
  const kcal = Math.round((bmr * ACTIVITY[p.activity] * GOAL_KCAL[p.goal]) / 10) * 10;
  const protein = Math.round(p.weightKg * PROTEIN_PER_KG[p.goal]);
  const fat = Math.round(p.weightKg * 0.9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat };
}

/** 35 ml/kg + training + heat (summer, Saharan wilayas). Rounded to 250 ml. */
export function waterTarget(p: Profile, wilaya: Wilaya | undefined, date = new Date()) {
  let ml = p.weightKg * 35;
  if (p.activity === 'high' || p.activity === 'athlete') ml += 500;
  if (isHotSeason(date)) ml += 500;
  if (wilaya?.climate === 'sahara') ml += 500;
  return Math.round(ml / 250) * 250;
}
