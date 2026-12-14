# HEARTH (Hearth-Web)

Explore **Nairobi CBD office space** in 3D and turn listing photos into cinematic walkthroughs. Office rentals only.

> **Sample data.** Rents, areas, fit-out and amenities in `src/data/listings.json` are fictional placeholders (`sample: true`) and labelled as such in the UI. Building names are real landmarks used for orientation only.
> Map data © OpenStreetMap contributors (ODbL).

## Run (no keys, no cost)
```bash
npm install
npm run dev        # http://localhost:3000
```
1. The city loads from OSM footprints. Three labelled towers have sample listings (Times Tower, ICEA Building, Co-operative Bank House).
2. Click a tower → camera flies in, floor slab highlights, listing card opens.
3. **Generate walkthrough** → upload 1–12 stills (or **Use sample stills**).
4. The job runs on the in-memory queue; the mock providers return a sample 3D room and your browser renders a 15–45 s Ken-Burns cut from the stills (MediaRecorder → WebM). Tabs: Walkthrough · Stills vs video · 3D proxy.

Time-of-day presets (Day / Golden hour / Evening / Night) are in the top bar.

## Architecture
```
src/components   City.tsx (OSM extrusion, roads, traffic), Scene.tsx (lights, sky, camera), UI panels
src/server       providers.ts (VideoProvider / MeshProvider + mock, fal), jobs.ts (queue), storage.ts (local | S3 slot)
src/app/api      /api/jobs (upload+status), /api/files (local assets), /api/placeholder (sample stills)
scripts          fetch-osm.mjs (Overpass → src/data/osm-cbd.json), make-sample-mesh.mjs
```
Providers are chosen by env (`.env.example`): `HEARTH_VIDEO_PROVIDER` / `HEARTH_MESH_PROVIDER` = `mock` | `fal` (implemented, untested without a key) | `replicate`, `local` (ComfyUI) — stubs.
Large files go to `./local-assets` (gitignored); `Storage` has an S3/R2 slot (not implemented).

## Refresh map data
`node scripts/fetch-osm.mjs` (bbox + origin at top of the script).
