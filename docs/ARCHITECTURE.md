# Architecture
Browser: Next.js app (`src/app`), R3F scene (`src/components/Scene.tsx`, `City.tsx`), zustand store (`src/lib/store.ts`).
Data: `src/data/osm-cbd.json` (from `scripts/fetch-osm.mjs`, ODbL), `src/data/listings.json` (sample).
Server (Next API routes): `/api/jobs` upload + status, `/api/files/*` local assets, `/api/placeholder/[id]` sample stills.
Pipeline (`src/server`): `jobs.ts` in-memory queue → `providers.ts` (`VideoProvider`, `MeshProvider`; mock default, fal) → `storage.ts` (local `./local-assets`, S3/R2 slot).
Mock video: server returns no clip; `src/lib/kenburns.ts` renders a cut from the stills in the browser.
