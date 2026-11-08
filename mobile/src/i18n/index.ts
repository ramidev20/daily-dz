import { useApp } from '../store/app';
import type { Locale, Product } from '../data/types';
import { ar } from './ar';
import { fr, type Dict } from './fr';

const DICTS: Record<Locale, Dict> = { fr, ar };

/**
 * Translations + direction helpers. RTL is applied per component (row direction, text alignment)
 * so switching language is instant and works the same on native and web.
 */
export function useT() {
  const locale = useApp((s) => s.settings.locale);
  const rtl = locale === 'ar';
  return {
    t: DICTS[locale],
    locale,
    rtl,
    row: rtl ? 'flex-row-reverse' : 'flex-row',
    name: (p: Product) => (rtl ? p.nameAr : p.nameFr),
    /** Mirror horizontal offsets / chevrons in RTL */
    dir: rtl ? -1 : 1,
  } as const;
}

export type { Dict };
