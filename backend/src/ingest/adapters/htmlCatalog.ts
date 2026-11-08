import * as cheerio from 'cheerio';
import { z } from 'zod';
import { parseDzd } from '../../lib/locale.js';
import { MARKET_KINDS } from '../../services/types.js';
import type { SourceAdapter } from '../types.js';

/**
 * Config-driven scraper for a public product listing page. One price_sources row per
 * site/page, so adding a retailer is a DB insert + selectors, not a deploy.
 *
 * ONLY point this at sites whose terms allow it, or with the retailer's written OK.
 * A partner JSON feed is always preferable. robots.txt is honoured below.
 */
const Config = z.object({
  adapter: z.literal('html'),
  urls: z.array(z.string().url()).min(1),
  item: z.string(),               // CSS selector of a product card
  name: z.string(),               // selector inside the card
  price: z.string(),              // selector inside the card
  ref: z.string().optional(),     // attribute on the card holding a stable id (e.g. "data-sku")
  wilayaCode: z.number().int(),
  marketType: z.enum(MARKET_KINDS),
  delayMs: z.number().int().min(1000).default(3000),
});

async function robotsAllows(url: URL, ua: string): Promise<boolean> {
  const res = await fetch(new URL('/robots.txt', url), { headers: { 'user-agent': ua } }).catch(() => null);
  if (!res?.ok) return true;
  let applies = false;
  const disallowed: string[] = [];
  for (const line of (await res.text()).split(/\r?\n/)) {
    const [k, ...rest] = line.split(':');
    const key = k?.trim().toLowerCase();
    const val = rest.join(':').trim();
    if (key === 'user-agent') applies = val === '*' || ua.toLowerCase().includes(val.toLowerCase());
    else if (applies && key === 'disallow' && val) disallowed.push(val);
  }
  return !disallowed.some((p) => url.pathname.startsWith(p));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const htmlCatalogAdapter: SourceAdapter = {
  name: 'html',
  async *fetch({ source, signal }) {
    const cfg = Config.parse(source.config);
    const ua = process.env.SCRAPER_USER_AGENT ?? 'DZRoutinePriceBot/0.1';
    for (const href of cfg.urls) {
      const url = new URL(href);
      if (!(await robotsAllows(url, ua))) throw new Error(`robots.txt disallows ${url.pathname}`);
      const res = await fetch(url, { headers: { 'user-agent': ua, 'accept-language': 'fr-DZ,fr;q=0.9,ar;q=0.8' }, signal });
      if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
      const $ = cheerio.load(await res.text());
      for (const el of $(cfg.item).toArray()) {
        const card = $(el);
        const name = card.find(cfg.name).first().text().trim();
        const price = parseDzd(card.find(cfg.price).first().text());
        if (!name || price === null) continue;
        yield {
          externalRef: (cfg.ref && card.attr(cfg.ref)) || name.toLowerCase(),
          rawName: name,
          priceDzd: price,
          quantity: 1, // pack size is resolved by the mapping's unit_factor
          wilayaCode: cfg.wilayaCode,
          marketType: cfg.marketType,
        };
      }
      await sleep(cfg.delayMs);
    }
  },
};
