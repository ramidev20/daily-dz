/**
 * Supported currencies. Internally every amount is stored in the BASE currency (Algerian dinar,
 * the currency of the price data) and converted for display, so switching currency keeps
 * budgets, bills and prices consistent.
 *
 * `perUSD` are INDICATIVE rates (units per 1 US dollar), editable by the user in the app.
 */
export type CurrencyGroup = 'dinar' | 'dollar' | 'other';

export interface Currency {
  code: string;
  flag: string;
  group: CurrencyGroup;
  symbol: string;          // Latin-script symbol
  symbolAr?: string;       // Arabic-script symbol, used when the UI is in Arabic
  pos: 'pre' | 'post';     // $5 vs 5 DA
  decimals: 0 | 2 | 3;
  perUSD: number;
  name: { en: string; fr: string; ar: string };
}

const c = (
  code: string, flag: string, group: CurrencyGroup, symbol: string, symbolAr: string | undefined,
  pos: Currency['pos'], decimals: Currency['decimals'], perUSD: number, en: string, fr: string, ar: string,
): Currency => ({ code, flag, group, symbol, symbolAr, pos, decimals, perUSD, name: { en, fr, ar } });

export const BASE_CURRENCY = 'DZD';

export const CURRENCIES: Currency[] = [
  // Dinars
  c('DZD', '🇩🇿', 'dinar', 'DA', 'د.ج', 'post', 0, 134, 'Algerian dinar', 'Dinar algérien', 'دينار جزائري'),
  c('TND', '🇹🇳', 'dinar', 'DT', 'د.ت', 'post', 3, 3.1, 'Tunisian dinar', 'Dinar tunisien', 'دينار تونسي'),
  c('LYD', '🇱🇾', 'dinar', 'LD', 'ل.د', 'post', 3, 5.4, 'Libyan dinar', 'Dinar libyen', 'دينار ليبي'),
  c('KWD', '🇰🇼', 'dinar', 'KD', 'د.ك', 'post', 3, 0.307, 'Kuwaiti dinar', 'Dinar koweïtien', 'دينار كويتي'),
  c('BHD', '🇧🇭', 'dinar', 'BD', 'د.ب', 'post', 3, 0.376, 'Bahraini dinar', 'Dinar bahreïni', 'دينار بحريني'),
  c('JOD', '🇯🇴', 'dinar', 'JD', 'د.أ', 'post', 3, 0.709, 'Jordanian dinar', 'Dinar jordanien', 'دينار أردني'),
  c('IQD', '🇮🇶', 'dinar', 'IQD', 'د.ع', 'post', 0, 1310, 'Iraqi dinar', 'Dinar irakien', 'دينار عراقي'),
  c('RSD', '🇷🇸', 'dinar', 'дин.', undefined, 'post', 0, 108, 'Serbian dinar', 'Dinar serbe', 'دينار صربي'),
  // Dollars
  c('USD', '🇺🇸', 'dollar', '$', undefined, 'pre', 2, 1, 'US dollar', 'Dollar américain', 'دولار أمريكي'),
  c('CAD', '🇨🇦', 'dollar', 'CA$', undefined, 'pre', 2, 1.38, 'Canadian dollar', 'Dollar canadien', 'دولار كندي'),
  c('AUD', '🇦🇺', 'dollar', 'A$', undefined, 'pre', 2, 1.53, 'Australian dollar', 'Dollar australien', 'دولار أسترالي'),
  c('NZD', '🇳🇿', 'dollar', 'NZ$', undefined, 'pre', 2, 1.68, 'New Zealand dollar', 'Dollar néo-zélandais', 'دولار نيوزيلندي'),
  c('HKD', '🇭🇰', 'dollar', 'HK$', undefined, 'pre', 2, 7.8, 'Hong Kong dollar', 'Dollar de Hong Kong', 'دولار هونغ كونغ'),
  c('SGD', '🇸🇬', 'dollar', 'S$', undefined, 'pre', 2, 1.33, 'Singapore dollar', 'Dollar de Singapour', 'دولار سنغافوري'),
  c('TWD', '🇹🇼', 'dollar', 'NT$', undefined, 'pre', 0, 31.5, 'New Taiwan dollar', 'Dollar de Taïwan', 'دولار تايواني'),
  // Others
  c('EUR', '🇪🇺', 'other', '€', undefined, 'post', 2, 0.92, 'Euro', 'Euro', 'يورو'),
  c('GBP', '🇬🇧', 'other', '£', undefined, 'pre', 2, 0.78, 'Pound sterling', 'Livre sterling', 'جنيه إسترليني'),
  c('CHF', '🇨🇭', 'other', 'CHF', undefined, 'post', 2, 0.86, 'Swiss franc', 'Franc suisse', 'فرنك سويسري'),
  c('MAD', '🇲🇦', 'other', 'DH', 'د.م.', 'post', 2, 9.9, 'Moroccan dirham', 'Dirham marocain', 'درهم مغربي'),
  c('EGP', '🇪🇬', 'other', 'E£', 'ج.م', 'post', 2, 48, 'Egyptian pound', 'Livre égyptienne', 'جنيه مصري'),
  c('SAR', '🇸🇦', 'other', 'SAR', 'ر.س', 'post', 2, 3.75, 'Saudi riyal', 'Riyal saoudien', 'ريال سعودي'),
  c('AED', '🇦🇪', 'other', 'AED', 'د.إ', 'post', 2, 3.6725, 'UAE dirham', 'Dirham émirati', 'درهم إماراتي'),
  c('QAR', '🇶🇦', 'other', 'QR', 'ر.ق', 'post', 2, 3.64, 'Qatari riyal', 'Riyal qatari', 'ريال قطري'),
  c('TRY', '🇹🇷', 'other', '₺', undefined, 'pre', 2, 40, 'Turkish lira', 'Livre turque', 'ليرة تركية'),
  c('RUB', '🇷🇺', 'other', '₽', undefined, 'post', 2, 90, 'Russian ruble', 'Rouble russe', 'روبل روسي'),
  c('JPY', '🇯🇵', 'other', '¥', undefined, 'pre', 0, 150, 'Japanese yen', 'Yen japonais', 'ين ياباني'),
  c('CNY', '🇨🇳', 'other', '¥', undefined, 'pre', 2, 7.2, 'Chinese yuan', 'Yuan chinois', 'يوان صيني'),
  c('KRW', '🇰🇷', 'other', '₩', undefined, 'pre', 0, 1380, 'South Korean won', 'Won sud-coréen', 'وون كوري'),
  c('INR', '🇮🇳', 'other', '₹', undefined, 'pre', 2, 85, 'Indian rupee', 'Roupie indienne', 'روبية هندية'),
  c('BRL', '🇧🇷', 'other', 'R$', undefined, 'pre', 2, 5.5, 'Brazilian real', 'Réal brésilien', 'ريال برازيلي'),
];

export const CURRENCY_BY_CODE = Object.fromEntries(CURRENCIES.map((x) => [x.code, x])) as Record<string, Currency>;

/** Default (indicative) value of 1 unit of `code` in base dinars. */
export const defaultBasePerUnit = (code: string) => {
  const cur = CURRENCY_BY_CODE[code] ?? CURRENCY_BY_CODE[BASE_CURRENCY]!;
  return CURRENCY_BY_CODE[BASE_CURRENCY]!.perUSD / cur.perUSD;
};
