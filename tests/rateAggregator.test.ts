import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRawListing, selectCheapestOffers, parseRent, sqmToSqft } from '../src/lib/rateAggregator.ts';

test('sqm->sqft rounds', () => assert.equal(sqmToSqft(100), 1076));
test('parses (80+20) notation', () => assert.deepEqual(parseRent('(80+20)'), { base: 80, service: 20 }));
test('rejects non-approved portal', () => assert.equal(normalizeRawListing({ source: 'example.com', towerSlug: 'icea-building', areaSqFt: 2000, baseRent: 90 }), null));
test('rejects area < 400 sqft', () => assert.equal(normalizeRawListing({ source: 'buyrentkenya.com', towerSlug: 'icea-building', areaSqFt: 300, baseRent: 90 }), null));
test('imputes service charge baseline', () => { const o = normalizeRawListing({ source: 'buyrentkenya.com', towerSlug: 'britam-tower', areaSqFt: 2000, baseRent: 100 })!; assert.equal(o.serviceSqFt, 30); assert.equal(o.serviceImputed, true); assert.equal(o.allInSqFt, 130); });
test('quarterly service charge / 3', () => { const o = normalizeRawListing({ source: 'buyrentkenya.com', towerSlug: 'icea-building', areaSqFt: 2000, baseRent: 90, serviceChargeQuarterly: 60 })!; assert.equal(o.serviceSqFt, 20); });
test('cheapest per group, tie -> trust rank, savings vs dearest', () => {
  const mk = (src: string, base: number, area = 2000) => normalizeRawListing({ source: src, sourceUrl: `https://${src}/x`, towerSlug: 'icea-building', areaSqFt: area, baseRent: base, serviceCharge: 22 })!;
  const r = selectCheapestOffers([mk('buyrentkenya.com', 90), mk('knightfrank.co.ke', 90), mk('property24.co.ke', 100), mk('buyrentkenya.com', 90, 5000)]);
  assert.equal(r.length, 2);
  const g = r.find((o) => o.areaSqFt === 2000)!;
  assert.equal(g.source, 'Knight Frank Kenya'); assert.equal(g.comparisonMeta!.monthlySavingsKES, 20000);
});
