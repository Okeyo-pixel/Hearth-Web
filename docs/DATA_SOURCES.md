# Data sources and licences

| Data | Source | Licence / terms | Used for |
|---|---|---|---|
| Building footprints, heights/levels, names, roads | OpenStreetMap via Overpass API (`scripts/fetch-osm.mjs`) | ODbL 1.0 — © OpenStreetMap contributors; attribution shown in app footer | City geometry, hero building matching |
| Indicative rents | Knight Frank Africa Office Market Dashboard (H2 2025 / H1 2026): Nairobi prime Grade A ≈ US$13/sqm/month ≈ KES 1,684/sqm (Business Daily, June figure). Cytonn Nairobi Metropolitan Area office report: average asking rent KES 105/sqft ≈ KES 1,130/sqm (2025). Broll Kenya (older, undated): Upper Hill A-grade KES 126/sqft ≈ KES 1,365/sqm, excl. VAT & service charge | Published reports/press; figures cited, not copied wholesale | Bounding the sample rents (KES 1,100–1,700/sqm/month). |

Conversions: 1 sqm = 10.764 sqft. Rents in `listings.json` are **sample figures inside these ranges, labelled "indicative"**, never real listings.

## Not used (deliberately)
- Broker listing sites (BuyRentKenya, Pam Golding, etc.): copyrighted listings/photos; not scraped.
- Floors, areas, fit-out, availability, amenities: invented placeholders (`sample: true`).

## Planned
- Wikidata for floor counts/heights where OSM lacks them (check coverage per building).
- Wikimedia Commons exterior photos (CC-licensed) with per-image attribution recorded here before use.

## Open items to verify
- Knight Frank figures should be checked against the original PDFs; one secondary source quoted a different core-CBD figure (US$16.5/sqm).
- Building names match OSM tags; OSM positions/heights are as mapped and unverified on site.

## Listing sources: robots.txt and terms check (2026-12-14, `npm run sync`)
The 8 approved sources in `src/config/approvedSources.ts` are only *candidates*. **None is scraped.** `HEARTH_SCRAPE_ENABLED` is empty; a domain may be enabled only after a human reads its terms of use. Partner feeds (`partner-feeds/*.json`) are the main route.

| Domain | robots.txt | Decision |
|---|---|---|
| knightfrank.co.ke | reachable; `*` group has no root disallow | not enabled; terms unreviewed |
| regent-mgt.com | unreachable from this PC | not enabled |
| tysons.co.ke | unreachable from this PC | not enabled |
| lloydmasika.co.ke | reachable | not enabled; terms unreviewed |
| pamgolding.co.ke | disallows `/property…` paths | not enabled |
| buyrentkenya.com | reachable | not enabled; terms unreviewed |
| property24.co.ke | disallows `/Listing/` (listing pages) | not enabled; effectively disallowed |
| kenyapropertycentre.com | reachable; blocks several bots | not enabled; terms unreviewed |

robots.txt is not the site's terms of use; a permissive robots.txt does not authorise scraping. Rules: 1 request / 2 s, clear User-Agent, no photo downloading or hotlinking, log every skip (`src/data/sync-log.json`).

## Tower unit data (`src/data/towers.ts`)
All sizes, rents, service charges, parking and fit-out are **sample**. The UI shows "Sample data: no live source yet". No badge names a portal/agency or claims savings unless an offer was actually collected (`provenance` is `partner-feed`/`collected`). The "lowest all-in rate" badge compares sample units inside one building only.

## HDRI environment maps (public/hdri/, 1k)
Poly Haven, CC0 (no attribution required; credited anyway): `day.hdr` = Kloofendal 48d Partly Cloudy (Pure Sky); `dusk.hdr` = Evening Road 01 (Pure Sky); `night.hdr` = Dikhololo Night (Greg Zaal). Source: https://polyhaven.com
