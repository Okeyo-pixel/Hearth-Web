/** Commercial leasing layer. EVERY figure from src/data/towers.ts is SAMPLE until real listings are collected. */
export type FitOut = 'Fitted' | 'Partitioned' | 'Open-plan' | 'Executive' | 'Shell & Core';
export type Provenance = 'sample' | 'partner-feed' | 'collected';

export type RawListing = {
  source: string;            // domain or partner name
  sourceUrl?: string;
  towerSlug: string;
  label?: string;
  floor?: number;
  fitOut?: FitOut;
  areaSqm?: number; areaSqFt?: number;
  baseRent?: number | string;        // KES/sqft/month, or "(80+20)" notation = base + service
  serviceCharge?: number | string;   // KES/sqft/month
  serviceChargeQuarterly?: number;   // KES/sqft/quarter
  parkingBayKES?: number;
};
export type Offer = {
  towerSlug: string; label: string; floor?: number; fitOut?: FitOut; areaSqFt: number;
  baseRentSqFt: number; serviceSqFt: number; serviceImputed: boolean; allInSqFt: number; parkingBayKES: number;
  source: string; sourceUrl?: string; provenance: Provenance;
  comparisonMeta?: { winningSource: string; winningUrl?: string; establishedSourcesCompared: string[]; monthlySavingsKES: number };
};
export type Unit = Offer & { id: string };
export type Tower = {
  slug: string; name: string; osmBuildingId: string; district: string; address: string; floors: number; heightM: number;
  kind: 'open-market' | 'institutional'; profile: string; units: Unit[];
};
