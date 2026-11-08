import type { Locale, Unit } from '../data/types';

const group = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export const CURRENCY: Record<Locale, string> = { fr: 'DA', ar: 'د.ج' };

export const formatDzd = (n: number, locale: Locale) => `${group(n)} ${CURRENCY[locale]}`;

export const formatPct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}%`;

const UNITS: Record<Locale, Record<Unit, string>> = {
  fr: { kg: 'kg', l: 'L', piece: 'pièce', pack: 'boîte' },
  ar: { kg: 'كغ', l: 'لتر', piece: 'حبة', pack: 'علبة' },
};
const SMALL: Record<Locale, { kg: string; l: string }> = { fr: { kg: 'g', l: 'ml' }, ar: { kg: 'غ', l: 'مل' } };

export const unitLabel = (u: Unit, locale: Locale) => UNITS[locale][u];

export function formatQty(qty: number, unit: Unit, locale: Locale) {
  if ((unit === 'kg' || unit === 'l') && qty < 1) return `${Math.round(qty * 1000)} ${SMALL[locale][unit]}`;
  return `${Math.round(qty * 100) / 100} ${UNITS[locale][unit]}`;
}

export const formatLiters = (ml: number) => `${(ml / 1000).toFixed(ml % 1000 === 0 ? 0 : 1)} L`;
