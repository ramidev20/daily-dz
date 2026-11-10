import { getLocales } from 'expo-localization';
import { CURRENCY_BY_CODE } from '../data/currencies';
import type { Locale } from '../data/types';

const SUPPORTED: Locale[] = ['en', 'fr', 'ar', 'de', 'es', 'ru', 'ja', 'zh', 'tr'];

/** First supported device language, else French. */
export function deviceLocale(): Locale {
  try {
    for (const l of getLocales()) {
      if (l.languageCode && (SUPPORTED as string[]).includes(l.languageCode)) return l.languageCode as Locale;
    }
  } catch {
    /* not available (tests, old runtimes) */
  }
  return 'fr';
}

/** Device currency if we support it, else the Algerian dinar. */
export function deviceCurrency(): string {
  try {
    const code = getLocales()[0]?.currencyCode;
    if (code && CURRENCY_BY_CODE[code]) return code;
  } catch {
    /* ignore */
  }
  return 'DZD';
}
