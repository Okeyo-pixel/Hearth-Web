import osm from '@/data/osm-cbd.json';
import listingData from '@/data/listings.json';
import type { Hero, Listing, OsmBuilding, OsmRoad } from './types';

export const FLOOR_H = 3.8;
export const attribution = osm.attribution as string;
export const buildings = osm.buildings as OsmBuilding[];
export const roads = osm.roads as OsmRoad[];
export const listings = listingData.listings as Listing[];
export const disclaimer = listingData._disclaimer;

/** The three slice buildings, bound to real OSM footprints. Height falls back when OSM has no tag. */
const HERO_DEFS = [
  { id: 'times-tower', name: 'Times Tower', osmId: 1579741701, fallbackH: 100 },
  { id: 'icea-building', name: 'ICEA Building', osmId: 1580261147, fallbackH: 78 },
  { id: 'coop-house', name: 'Co-operative Bank House', osmId: 1560492613, fallbackH: 90 },
];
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
