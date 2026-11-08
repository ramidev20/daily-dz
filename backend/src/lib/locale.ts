// Algeria is UTC+1 all year (no DST), but always go through the tz database.
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' });

/** 'YYYY-MM-DD' of the Algiers-local business day containing `d`. */
export const algiersDay = (d: Date = new Date()): string => dayFmt.format(d);

/** Noon Algiers on the given local day — the canonical timestamp for undated scraped prices. */
export const algiersNoon = (day: string): Date => new Date(`${day}T12:00:00+01:00`);

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';

/**
 * Parse a DZD price as written on Algerian tags / sites:
 * "1 250,00 DA", "1.250 DA", "1250.00", "٢٥٠ دج", "350DA".
 * Returns null when nothing sensible can be extracted.
 */
export function parseDzd(raw: string): number | null {
  let s = raw.replace(/[٠-٩]/g, (c) => String(ARABIC_INDIC.indexOf(c)));
  s = s.replace(/[^\d.,]/g, ''); // drops DA, دج, spaces, NBSP, thin spaces
  if (!s) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  const decIdx = Math.max(lastComma, lastDot);
  // A separator is decimal only if it is followed by 1–2 digits at the end.
  if (decIdx >= 0 && /^[.,]\d{1,2}$/.test(s.slice(decIdx))) {
    s = s.slice(0, decIdx).replace(/[.,]/g, '') + '.' + s.slice(decIdx + 1);
  } else {
    s = s.replace(/[.,]/g, '');
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}
