import { useMemo } from 'react';
import { CURRENCY_BY_CODE, defaultBasePerUnit, type Currency } from '../data/currencies';
import type { Locale } from '../data/types';
import { DICTS } from '../i18n';
import { useApp } from '../store/app';

export interface Money {
  currency: Currency;
  symbol: string;
  /** base dinars per 1 unit of the display currency */
  basePerUnit: number;
  fromBase: (base: number) => number;
  toBase: (display: number) => number;
  /** Format a BASE amount in the display currency. */
  fmt: (base: number, opts?: { compact?: boolean; decimals?: number }) => string;
  /** Format an amount that is already in display units. */
  fmtDisplay: (display: number, opts?: { compact?: boolean; decimals?: number }) => string;
  /** BASE amount → editable text in display units ('' for 0). */
  toInput: (base: number | null | undefined) => string;
  /** A "nice" reference amount in display units for per-money ratios (≈100 DZD, at least 1 unit). */
  refDisplay: number;
}

const groupDigits = (int: string, sep: string) => int.replace(/\B(?=(\d{3})+(?!\d))/g, sep);

function niceNumber(x: number) {
  if (x <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(x));
  const candidates = [1, 2, 5, 10].map((m) => m * p);
  return candidates.reduce((best, c) => (Math.abs(Math.log(c / x)) < Math.abs(Math.log(best / x)) ? c : best));
}

/** Parse what the user typed ("1 250,5", "1,250.50", "12.5") into a number. */
export function parseAmount(text: string): number {
  let s = text.replace(/[^\d.,]/g, '');
  const decIdx = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
  // A separator is the decimal mark only if 1–2 digits follow it ("12,5", "3.75"); otherwise it groups thousands.
  const tail = decIdx >= 0 ? s.length - decIdx - 1 : 0;
  if (decIdx >= 0 && tail >= 1 && tail <= 2) {
    s = s.slice(0, decIdx).replace(/[.,]/g, '') + '.' + s.slice(decIdx + 1);
  } else {
    s = s.replace(/[.,]/g, '');
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

export function makeMoney(code: string, rateOverride: number | null | undefined, locale: Locale): Money {
  const currency = CURRENCY_BY_CODE[code] ?? CURRENCY_BY_CODE.DZD!;
  const basePerUnit = rateOverride && rateOverride > 0 ? rateOverride : defaultBasePerUnit(currency.code);
  const { decimal, group } = DICTS[locale].meta;
  const symbol = locale === 'ar' && currency.symbolAr ? currency.symbolAr : currency.symbol;
  // Euro and pound-like symbols lead in English; otherwise follow the currency's convention.
  const pre = currency.pos === 'pre' || (currency.code === 'EUR' && (locale === 'en' || locale === 'zh' || locale === 'ja'));

  const fmtDisplay: Money['fmtDisplay'] = (v, opts = {}) => {
    const neg = v < 0;
    let a = Math.abs(v);
    let suffix = '';
    if (opts.compact && a >= 1000) {
      if (a >= 1e6) { a /= 1e6; suffix = 'M'; } else { a /= 1e3; suffix = 'k'; }
    }
    let d = opts.decimals ?? currency.decimals;
    if (opts.decimals === undefined) {
      if (suffix) d = a < 10 ? 1 : 0;
      else if (a >= 1000) d = 0;
      else if (d === 3 && a >= 100) d = 2;
    }
    const [int, rawFrac] = a.toFixed(d).split('.');
    // Round amounts drop their zeros ($12 rather than $12.00) unless decimals were requested explicitly.
    const frac = rawFrac && (opts.decimals !== undefined || !/^0+$/.test(rawFrac)) ? rawFrac : '';
    const num = groupDigits(int!, group) + (frac ? decimal + frac : '') + suffix;
    const body = pre ? `${symbol}${num}` : `${num} ${symbol}`;
    return neg ? `−${body}` : body;
  };

  const fromBase = (b: number) => b / basePerUnit;
  const toBase = (d: number) => d * basePerUnit;
  return {
    currency,
    symbol,
    basePerUnit,
    fromBase,
    toBase,
    fmtDisplay,
    fmt: (b, opts) => fmtDisplay(fromBase(b), opts),
    toInput: (b) => {
      if (!b) return '';
      const v = fromBase(b);
      const d = currency.decimals === 0 || v >= 1000 ? 0 : currency.decimals;
      return String(Number(v.toFixed(d)));
    },
    refDisplay: Math.max(1, niceNumber(fromBase(100))),
  };
}

/** Money helpers bound to the user's currency, rate and language. */
export function useMoney(): Money {
  const code = useApp((s) => s.settings.currency);
  const rate = useApp((s) => s.settings.rateOverride);
  const locale = useApp((s) => s.settings.locale);
  return useMemo(() => makeMoney(code, rate, locale), [code, rate, locale]);
}
