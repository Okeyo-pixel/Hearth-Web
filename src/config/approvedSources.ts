/** Allowlist of sites we may CONSIDER as listing sources, in trust-rank order.
 *  Being on this list is NOT permission to scrape: see docs/DATA_SOURCES.md and SCRAPE_ENABLED in the sync script. */
export const APPROVED_SOURCES = [
  { name: 'Knight Frank Kenya', domain: 'knightfrank.co.ke' },
  { name: 'Regent Management', domain: 'regent-mgt.com' },
  { name: 'Tysons Limited', domain: 'tysons.co.ke' },
  { name: 'Lloyd Masika', domain: 'lloydmasika.co.ke' },
  { name: 'Pam Golding Properties Kenya', domain: 'pamgolding.co.ke' },
  { name: 'BuyRentKenya', domain: 'buyrentkenya.com' },
  { name: 'Property24 Kenya', domain: 'property24.co.ke' },
  { name: 'Kenya Property Centre', domain: 'kenyapropertycentre.com' },
] as const;

const host = (s: string) => { try { return new URL(s.includes('://') ? s : `https://${s}`).hostname.toLowerCase().replace(/^www\./, ''); } catch { return s.toLowerCase().replace(/^www\./, ''); } };
export function sourceRank(urlOrDomain: string): number { const h = host(urlOrDomain); return APPROVED_SOURCES.findIndex((s) => h === s.domain || h.endsWith('.' + s.domain)); }
export const isApprovedSource = (urlOrDomain: string) => sourceRank(urlOrDomain) >= 0;
export const sourceName = (urlOrDomain: string) => APPROVED_SOURCES[sourceRank(urlOrDomain)]?.name ?? urlOrDomain;
