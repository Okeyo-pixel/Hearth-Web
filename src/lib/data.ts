import city from '@/data/city.json';
import listingData from '@/data/listings.json';
import type { Landmark, Listing, Road } from './types';

export const FLOOR_H = city.floorHeight;
export const roads = city.roads as Road[];
export const landmarks = city.landmarks as Landmark[];
export const park = city.park;
export const clusters = city.clusters;
export const blockX = city.blockEdgesX;
export const blockZ = city.blockEdgesZ;
export const listings = listingData.listings as Listing[];
export const disclaimer = listingData._disclaimer;

export const landmarkById = (id: string) => landmarks.find((l) => l.id === id)!;
export const listingsFor = (buildingId: string) => listings.filter((l) => l.buildingId === buildingId);
export const floorsOf = (l: Landmark) => Math.max(2, Math.round(l.h / FLOOR_H));

/** Deterministic PRNG so the city is identical on every load. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
