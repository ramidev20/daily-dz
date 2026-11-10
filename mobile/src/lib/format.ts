import type { Unit } from '../data/types';
import type { Dict } from '../i18n/fr';

/** Number with the language's decimal separator. */
export const formatNum = (n: number, t: Dict, digits = 1) => n.toFixed(digits).replace('.', t.meta.decimal);

export const formatPct = (n: number, t: Dict) =>
  `${n > 0 ? '+' : n < 0 ? '−' : ''}${formatNum(Math.abs(n), t)}%`;

export const unitLabel = (u: Unit, t: Dict) => t.units[u];

/** 0.25 kg → "250 g", 2 pieces → "2 pc" */
export function formatQty(qty: number, unit: Unit, t: Dict) {
  if (unit === 'kg' && qty < 1) return `${Math.round(qty * 1000)} ${t.units.g}`;
  if (unit === 'l' && qty < 1) return `${Math.round(qty * 1000)} ${t.units.ml}`;
  const v = Math.round(qty * 100) / 100;
  return `${String(v).replace('.', t.meta.decimal)} ${t.units[unit]}`;
}

export const formatLiters = (ml: number, t: Dict) =>
  `${(ml / 1000).toFixed(ml % 1000 === 0 ? 0 : 1).replace('.', t.meta.decimal)} L`;
