import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db.js';
import { MARKET_SCOPES } from '../services/types.js';

export const calculator = Router();

const Basket = z.object({
  wilayaCode: z.number().int().optional(),   // omitted → national prices
  marketScope: z.enum(MARKET_SCOPES).default('all'),
  budgetDzd: z.number().nonnegative().optional(),
  items: z.array(z.object({ productId: z.number().int(), quantity: z.number().positive() })).min(1).max(100),
});

const r2 = (n: number) => Math.round(n * 100) / 100;
const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * POST /v1/calculator/basket — cost + macros for a grocery list, priced with the same
 * resolver as the price screen. Also ranks items by protein per 100 DZD, the number a
 * budget-constrained lifter actually optimises.
 */
calculator.post('/calculator/basket', async (req, res) => {
  const b = Basket.parse(req.body);
  const ids = b.items.map((i) => i.productId);
  const { rows } = await pool.query(
    `SELECT p.id, p.slug, p.name_fr, p.name_ar, p.base_unit, p.grams_per_unit,
            n.kcal_100g, n.protein_100g, n.carbs_100g, n.fat_100g,
            cp.price_dzd, cp.basis, cp.is_stale
     FROM products p
     LEFT JOIN nutrition_facts n ON n.product_id = p.id
     LEFT JOIN current_prices($1::smallint, $2, $3::bigint[]) cp ON cp.product_id = p.id
     WHERE p.id = ANY($3::bigint[])`, [b.wilayaCode ?? null, b.marketScope, ids]);
  const byId = new Map(rows.map((r) => [Number(r.id), r]));

  const lines = b.items.map(({ productId, quantity }) => {
    const p = byId.get(productId);
    if (!p) return { productId, error: 'unknown_product' as const };
    const grams = quantity * Number(p.grams_per_unit);
    const f = grams / 100;
    const unitPrice = p.price_dzd === null ? null : Number(p.price_dzd);
    const cost = unitPrice === null ? null : r2(unitPrice * quantity);
    const protein = p.protein_100g === null ? null : r1(Number(p.protein_100g) * f);
    return {
      productId, slug: p.slug, nameFr: p.name_fr, nameAr: p.name_ar, unit: p.base_unit, quantity,
      unitPriceDzd: unitPrice, costDzd: cost, priceBasis: p.basis ?? null, priceStale: p.is_stale ?? null,
      kcal: p.kcal_100g === null ? null : Math.round(Number(p.kcal_100g) * f),
      proteinG: protein,
      carbsG: p.carbs_100g === null ? null : r1(Number(p.carbs_100g) * f),
      fatG: p.fat_100g === null ? null : r1(Number(p.fat_100g) * f),
      proteinPer100Dzd: cost && protein !== null ? r1((protein / cost) * 100) : null,
      // ≥ 20 % of kcal from protein — keeps cheap starches (semolina, bread) out of the "best protein" ranking
      proteinDense: Number(p.kcal_100g) > 0 &&(Number(p.protein_100g) * 4) / Number(p.kcal_100g) >= 0.2,
    };
  });

  const ok = lines.filter((l): l is Extract<typeof l, { slug: string }> => 'slug' in l);
  const sum = (k: 'costDzd' | 'kcal' | 'proteinG' | 'carbsG' | 'fatG') => ok.reduce((a, l) => a + (l[k] ?? 0), 0);
  const total = r2(sum('costDzd'));
  res.json({
    lines,
    totals: {
      costDzd: total, kcal: Math.round(sum('kcal')), proteinG: r1(sum('proteinG')), carbsG: r1(sum('carbsG')), fatG: r1(sum('fatG')),
      unpricedItems: ok.filter((l) => l.costDzd === null).map((l) => l.productId),
    },
    budget: b.budgetDzd === undefined ? null : { budgetDzd: b.budgetDzd, remainingDzd: r2(b.budgetDzd - total), over: total > b.budgetDzd },
    bestProteinValue: ok.filter((l) => l.proteinDense && l.proteinPer100Dzd !== null)
      .sort((a, z) => z.proteinPer100Dzd! - a.proteinPer100Dzd!).slice(0, 3).map((l) => l.productId),
  });
});
