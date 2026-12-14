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
