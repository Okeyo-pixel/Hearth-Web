// Usage: node scripts/sync-established-listings.ts
// Route 1 (main): partner feeds in ./partner-feeds/*.json (array of RawListing) -> normalised -> src/data/synced-cheapest-units.json
// Route 2 (OFF by default): portal collection. Only for domains listed in HEARTH_SCRAPE_ENABLED (comma-separated) AND whose robots.txt allows
//   the path. Enabling a domain means a human has read its terms of use. Photos are NEVER downloaded or hotlinked.
// Falls back to src/data/towers.ts sample units when nothing is collected (the app does this automatically when offers is empty).
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { APPROVED_SOURCES } from '../src/config/approvedSources.ts';
import type { RawListing } from '../src/types/leasing.ts';

const UA = 'HearthBot/0.1 (+https://github.com/Okeyo-pixel/Hearth-Web; contact via repo issues)';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const enabled = new Set((process.env.HEARTH_SCRAPE_ENABLED ?? '').split(',').map((s) => s.trim()).filter(Boolean));
const log: Record<string, unknown>[] = [];
let last = 0;
async function get(url: string) { // 1 request / 2 s
  const wait = Math.max(0, last + 2000 - Date.now()); if (wait) await sleep(wait); last = Date.now();
  return fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15000) });
}
/** Minimal robots.txt check for '*' group: is `p` disallowed? */
function robotsAllows(txt: string, p: string) {
  let inStar = false; const dis: string[] = [];
  for (const raw of txt.split(/\r?\n/)) { const [k, ...v] = raw.split(':'); const key = k.trim().toLowerCase(), val = v.join(':').trim();
    if (key === 'user-agent') inStar = val === '*'; else if (inStar && key === 'disallow' && val) dis.push(val); }
  return !dis.some((d) => p.startsWith(d));
}

const offers: RawListing[] = [];
// Route 1: partner feeds
for (const f of fs.existsSync('partner-feeds') ? fs.readdirSync('partner-feeds').filter((x) => x.endsWith('.json')) : []) {
  const rows = JSON.parse(fs.readFileSync(path.join('partner-feeds', f), 'utf8')) as RawListing[];
  offers.push(...rows); log.push({ route: 'partner-feed', file: f, rows: rows.length });
}
// Route 2: portals (robots check always runs and is logged; collection only if explicitly enabled)
for (const s of APPROVED_SOURCES) {
  const entry: Record<string, unknown> = { route: 'portal', domain: s.domain, enabled: enabled.has(s.domain) };
  try {
    const r = await get(`https://www.${s.domain}/robots.txt`); entry.robotsStatus = r.status;
    const txt = r.ok ? await r.text() : ''; entry.robotsAllowsRootSearch = r.ok ? robotsAllows(txt, '/') : null;
    if (!enabled.has(s.domain)) entry.action = 'skipped: not enabled (terms of use need human review)';
    else if (!r.ok || !robotsAllows(txt, '/')) entry.action = 'skipped: robots.txt unavailable or disallows';
    else {
      entry.action = 'experimental JSON-LD collection';
      const page = await get(`https://www.${s.domain}/`); const $ = cheerio.load(await page.text());
      entry.jsonLdBlocks = $('script[type="application/ld+json"]').length; // site-specific parsers are NOT implemented yet
    }
  } catch (e) { entry.error = String(e).slice(0, 120); entry.action = 'skipped: unreachable'; }
  log.push(entry);
}
fs.writeFileSync('src/data/synced-cheapest-units.json', JSON.stringify({ generatedAt: new Date().toISOString(), note: offers.length ? 'From partner feeds / permitted collection.' : 'Empty: app uses sample units from towers.ts.', offers }, null, 2));
fs.writeFileSync('src/data/sync-log.json', JSON.stringify(log, null, 2));
console.log(`offers: ${offers.length}`); for (const l of log) console.log(JSON.stringify(l));
