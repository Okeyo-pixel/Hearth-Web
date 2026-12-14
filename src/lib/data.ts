import osm from '@/data/osm-cbd.json';
import listingData from '@/data/listings.json';
import type { Hero, Listing, OsmBuilding, OsmRoad } from './types';
import { towers } from '@/data/towers';
import synced from '@/data/synced-cheapest-units.json';
import { normalizeRawListing, selectCheapestOffers } from './rateAggregator';
import type { Offer, Unit } from '@/types/leasing';

export const FLOOR_H = 3.8;
export const attribution = osm.attribution as string;
export const buildings = osm.buildings as OsmBuilding[];
export const roads = osm.roads as OsmRoad[];
const SQFT_PER_SQM = 10.7639;
/** Offers collected from partner feeds / permitted sources replace the sample units for that tower; otherwise sample units are used. */
const syncedOffers = selectCheapestOffers(((synced as { offers: Parameters<typeof normalizeRawListing>[0][] }).offers ?? []).map((o) => normalizeRawListing(o, { trusted: true })).filter((o): o is Offer => !!o));
export const unitsFor = (slug: string): Unit[] => {
  const real = syncedOffers.filter((o) => o.towerSlug === slug).map((o, i) => ({ ...o, id: `${slug}-s${i}` }));
  return real.length ? real : towers.find((t) => t.slug === slug)?.units ?? [];
};
const unitListing = (slug: string, u: Unit, n: number): Listing => {
  const t = towers.find((x) => x.slug === slug)!;
  return { id: `U-${slug}-${n}`, buildingId: slug, node: t.district, address: t.address, floor: u.floor ?? 1, nla: Math.round(u.areaSqFt / SQFT_PER_SQM),
    fitOut: u.fitOut ?? 'Fitted', rentPerSqm: Math.round(u.baseRentSqFt * SQFT_PER_SQM), serviceChargePerSqm: Math.round(u.serviceSqFt * SQFT_PER_SQM),
    rentBasis: 'indicative', parking: u.parkingBayKES ? `Bays at KES ${u.parkingBayKES.toLocaleString('en-KE')}/bay/month` : 'On request',
    amenities: ['Standby generator', 'Fibre-ready', 'Lifts', 'CCTV'], suite: `${u.label} · ${u.areaSqFt.toLocaleString('en-KE')} sq ft`, sample: true, unit: u };
};
const towerSlugs = new Set(towers.map((t) => t.slug));
export const listings: Listing[] = [
  ...(listingData.listings as Listing[]).filter((l) => !towerSlugs.has(l.buildingId)),
  ...towers.flatMap((t) => unitsFor(t.slug).map((u, i) => unitListing(t.slug, u, i))),
];
export const nodeOf = (id: string) => towers.find((t) => t.slug === id)?.district ?? listingsFor(id)[0]?.node ?? 'CBD';
export const disclaimer = listingData._disclaimer;

/** The three slice buildings, bound to real OSM footprints. Height falls back when OSM has no tag. */
const HERO_DEFS = listingData.heroes as { id: string; name: string; osmId: number; fallbackH: number }[];
export const heroes: Hero[] = HERO_DEFS.map((d) => {
  const b = buildings.find((x) => x.id === d.osmId)!;
  const x = b.fp.reduce((s, p) => s + p[0], 0) / b.fp.length, z = b.fp.reduce((s, p) => s + p[1], 0) / b.fp.length;
  return { ...d, x, z, h: b.h ?? d.fallbackH, fp: b.fp.map(([px, pz]) => [px - x, pz - z]) };
});
export const heroIds = new Set(HERO_DEFS.map((d) => d.osmId));
export const heroById = (id: string) => heroes.find((h) => h.id === id)!;
export const listingsFor = (buildingId: string) => listings.filter((l) => l.buildingId === buildingId);
export const floorsOf = (h: Hero) => Math.max(2, Math.round(h.h / FLOOR_H));

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
