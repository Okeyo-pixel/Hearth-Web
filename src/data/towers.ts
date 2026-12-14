import type { Tower, Unit } from '../types/leasing';

/** SAMPLE tower/unit data. Not real listings. Sizes, rents, service charges, parking and fit-out are placeholders
 *  until partner feeds or permitted collection supply real data. Heights/floors for the institutional towers come from OSM/public info. */
const u = (towerSlug: string, n: number, floor: number, fitOut: Unit['fitOut'], label: string, areaSqFt: number, base: number, service: number, bay: number): Unit => ({
  id: `${towerSlug}-${n}`, towerSlug, label, floor, fitOut, areaSqFt, baseRentSqFt: base, serviceSqFt: service, serviceImputed: false,
  allInSqFt: base + service, parkingBayKES: bay, source: 'Sample data', provenance: 'sample',
});

export const towers: Tower[] = [
  { slug: 'britam-tower', name: 'Britam Tower', osmBuildingId: 'britam-tower', district: 'Upper Hill', address: 'Hospital Road, Upper Hill', floors: 53, heightM: 200, kind: 'open-market',
    profile: 'Grade A tower in Upper Hill.', units: [u('britam-tower', 1, 12, 'Fitted', 'Full floor', 11740, 105, 30, 10000), u('britam-tower', 2, 24, 'Fitted', 'Half floor', 7800, 115, 30, 10000), u('britam-tower', 3, 30, 'Executive', 'Executive suite', 4220, 125, 30, 10000)] },
  { slug: 'uap-tower', name: 'UAP Old Mutual Tower', osmBuildingId: 'uap-tower', district: 'Upper Hill', address: 'Upper Hill Road, Upper Hill', floors: 33, heightM: 163, kind: 'open-market',
    profile: 'Landmark tower in Upper Hill.', units: [u('uap-tower', 1, 10, 'Shell & Core', 'Full floor', 12000, 100, 25, 10000), u('uap-tower', 2, 20, 'Fitted', 'Half floor', 6200, 110, 25, 10000), u('uap-tower', 3, 26, 'Fitted', 'Suite', 3000, 120, 25, 10000)] },
  { slug: 'icea-building', name: 'ICEA Building', osmBuildingId: 'icea-building', district: 'CBD', address: 'Kenyatta Avenue, Nairobi CBD', floors: 21, heightM: 78, kind: 'open-market',
    profile: 'Office building on Kenyatta Avenue.', units: [u('icea-building', 1, 6, 'Open-plan', 'Wing', 5400, 85, 22, 8500), u('icea-building', 2, 11, 'Fitted', 'Half floor', 3200, 90, 22, 8500), u('icea-building', 3, 15, 'Fitted', 'Fitted suite', 1650, 95, 22, 8500)] },
  { slug: 'anniversary-towers', name: 'Anniversary Towers', osmBuildingId: 'anniversary-towers', district: 'CBD', address: 'University Way, Nairobi CBD', floors: 21, heightM: 80, kind: 'open-market',
    profile: 'Office towers on University Way.', units: [u('anniversary-towers', 1, 8, 'Executive', 'Executive floor', 4600, 80, 20, 8000), u('anniversary-towers', 2, 12, 'Open-plan', 'Open-plan', 2800, 85, 20, 8000), u('anniversary-towers', 3, 16, 'Partitioned', 'Partitioned suite', 1400, 90, 20, 8000)] },
  { slug: 'times-tower', name: 'Times Tower', osmBuildingId: 'times-tower', district: 'CBD', address: 'Haile Selassie Avenue, Nairobi CBD', floors: 38, heightM: 140, kind: 'institutional',
    profile: 'Institutional building (Kenya Revenue Authority headquarters). Not offered on the open market.', units: [] },
  { slug: 'kicc', name: 'KICC', osmBuildingId: 'kicc', district: 'CBD', address: 'Harambee Avenue, Nairobi CBD', floors: 28, heightM: 105, kind: 'institutional',
    profile: 'Kenyatta International Convention Centre. Institutional profile; no open-market units.', units: [] },
];
export const towerBySlug = (slug: string) => towers.find((t) => t.slug === slug);
