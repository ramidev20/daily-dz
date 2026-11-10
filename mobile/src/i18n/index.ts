import { useApp } from '../store/app';
import type { Locale, Product } from '../data/types';
import { ar } from './ar';
import { de } from './de';
import { en } from './en';
import { es } from './es';
import { fr, type Dict } from './fr';
import { ja } from './ja';
import { NAME_COLUMNS, PRODUCT_NAMES } from './products';
import { ru } from './ru';
import { tr } from './tr';
import { zh } from './zh';

export const DICTS: Record<Locale, Dict> = { en, fr, ar, de, es, ru, ja, zh, tr };

/** Shown in their own language (endonyms), so they never need translating. */
export const LANGUAGES: { id: Locale; name: string; flag: string }[] = [
  { id: 'en', name: 'English', flag: '🇬🇧' },
  { id: 'fr', name: 'Français', flag: '🇫🇷' },
  { id: 'ar', name: 'العربية', flag: '🇩🇿' },
  { id: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { id: 'es', name: 'Español', flag: '🇪🇸' },
  { id: 'ru', name: 'Русский', flag: '🇷🇺' },
  { id: 'ja', name: '日本語', flag: '🇯🇵' },
  { id: 'zh', name: '中文', flag: '🇨🇳' },
  { id: 'tr', name: 'Türkçe', flag: '🇹🇷' },
];

export const isLocale = (x: unknown): x is Locale => typeof x === 'string' && x in DICTS;

/** Scripts Cairo doesn't cover (Cyrillic, CJK) use the platform font instead. */
export const usesSystemFont = (l: Locale) => l === 'ru' || l === 'ja' || l === 'zh';

export function productName(p: Product, locale: Locale) {
  if (locale === 'fr') return p.nameFr;
  if (locale === 'ar') return p.nameAr;
  return PRODUCT_NAMES[p.id]?.[NAME_COLUMNS[locale]] ?? p.nameFr;
}

/** Every known name of a product, lower-cased: search works in any language. */
export function productSearchText(p: Product) {
  return [p.id, p.nameFr, p.nameAr, ...(PRODUCT_NAMES[p.id] ?? [])].join(' ').toLowerCase();
}

/**
 * Translations + direction helpers. RTL is applied per component (row direction, text alignment)
 * so switching language is instant and works the same on native and web.
 */
export function useT() {
  const stored = useApp((s) => s.settings.locale);
  const locale: Locale = isLocale(stored) ? stored : 'fr';
  const rtl = locale === 'ar';
  return {
    t: DICTS[locale],
    locale,
    rtl,
    row: rtl ? 'flex-row-reverse' : 'flex-row',
    name: (p: Product) => productName(p, locale),
    /** Mirror horizontal offsets / chevrons in RTL */
    dir: rtl ? -1 : 1,
  } as const;
}

export type { Dict };
