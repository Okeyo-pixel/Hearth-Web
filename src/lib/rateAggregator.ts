import type { Offer, RawListing } from '../types/leasing';
import { isApprovedSource, sourceName, sourceRank } from '../config/approvedSources.ts';

/** Baseline service charge (KES/sqft/month) imputed only when a listing omits it. SAMPLE baselines. */
export const SERVICE_BASELINE: Record<string, number> = { 'britam-tower': 30, 'uap-tower': 25, 'icea-building': 22, 'anniversary-towers': 20 };
export const MIN_AREA_SQFT = 400;
export const sqmToSqft = (sqm: number) => Math.round(sqm * 10.7639);

/** Parses a number or "(80+20)" -> {base, service}. */
export function parseRent(v: number | string | undefined): { base?: number; service?: number } {
  if (v == null) return {};
  if (typeof v === 'number') return { base: v };
  const m = v.replace(/[,\s]/g, '').match(/^\(?(\d+(?:\.\d+)?)\+(\d+(?:\.\d+)?)\)?$/);
  if (m) return { base: +m[1], service: +m[2] };
  const n = parseFloat(v.replace(/[^\d.]/g, '')); return Number.isFinite(n) ? { base: n } : {};
}

/** Raw listing -> Offer, or null if unusable. `trusted` (partner feeds) bypasses the portal allowlist. */
export function normalizeRawListing(raw: RawListing, opts: { trusted?: boolean } = {}): Offer | null {
  if (!opts.trusted && !isApprovedSource(raw.sourceUrl ?? raw.source)) return null;
  const areaSqFt = raw.areaSqFt ?? (raw.areaSqm != null ? sqmToSqft(raw.areaSqm) : undefined);
  if (!areaSqFt || areaSqFt < MIN_AREA_SQFT) return null;
  const r = parseRent(raw.baseRent); if (r.base == null) return null;
  let service = r.service ?? (typeof raw.serviceCharge === 'string' ? parseRent(raw.serviceCharge).base : raw.serviceCharge);
  if (service == null && raw.serviceChargeQuarterly != null) service = raw.serviceChargeQuarterly / 3;
  const imputed = service == null; if (service == null) service = SERVICE_BASELINE[raw.towerSlug] ?? 0;
  return { towerSlug: raw.towerSlug, label: raw.label ?? `${areaSqFt.toLocaleString('en-KE')} sq ft`, floor: raw.floor, fitOut: raw.fitOut, areaSqFt,
    baseRentSqFt: r.base, serviceSqFt: +service.toFixed(2), serviceImputed: imputed, allInSqFt: +(r.base + service).toFixed(2), parkingBayKES: raw.parkingBayKES ?? 0,
    source: raw.sourceUrl ? sourceName(raw.sourceUrl) : raw.source, sourceUrl: raw.sourceUrl, provenance: opts.trusted ? 'partner-feed' : 'collected' };
}

/** Group by tower + area (±10%); keep the cheapest all-in offer per group (ties -> higher trust rank = lower index). */
export function selectCheapestOffers(offers: Offer[]): Offer[] {
  const groups: Offer[][] = [];
  for (const o of offers) {
    const g = groups.find((g) => g[0].towerSlug === o.towerSlug && Math.abs(g[0].areaSqFt - o.areaSqFt) / g[0].areaSqFt <= 0.1);
    g ? g.push(o) : groups.push([o]);
  }
  return groups.map((g) => {
    const rank = (o: Offer) => { const k = sourceRank(o.sourceUrl ?? o.source); return k < 0 ? 99 : k; };
    const sorted = [...g].sort((a, b) => a.allInSqFt - b.allInSqFt || rank(a) - rank(b));
    const win = sorted[0], dearest = sorted[sorted.length - 1];
    return { ...win, comparisonMeta: { winningSource: win.source, winningUrl: win.sourceUrl, establishedSourcesCompared: [...new Set(g.map((o) => o.source))],
      monthlySavingsKES: Math.round((dearest.allInSqFt - win.allInSqFt) * win.areaSqFt) } };
  });
}
