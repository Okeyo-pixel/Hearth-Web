# HEARTH roadmap

Rule: for every phase, write acceptance checks first, test for real (typecheck, build, dev server, browser), self-review against the original prompt, fix, then tick. Stop at the Phase 4 checkpoint.

## Phase 0 — Plan  [x]
Checks: `docs/ARCHITECTURE.md` and `docs/DECISIONS.md` exist and match the code.

## Phase 1 — Foundation  [~]
Checks: `npm run dev` and `next build` succeed; app branded HEARTH; git history in small commits.
- [x] Next.js 15 + R3F app, HEARTH branding, `hearth-web` package
- [x] git init, small commits
- [ ] Push to the Hearth-Web GitHub repo — **not done; needs Maurice's go-ahead and repo URL**

## Phase 2 — City  [x]
Checks: OSM footprints + heights extruded; roads; orbit camera; day/golden/evening/night switch visibly; click fly-to.
- [x] OSM footprints, heights/levels, roads (attribution shown)
- [x] Orbit camera + fly-to; WASD free-fly **not built**
- [x] Lighting presets (day/golden/evening/night)
- [ ] Re-verify golden/evening/night visually (only Day screenshot-checked)

## Phase 3 — Listings  [~]
Checks: 3 buildings clickable → card in KES with sample label.
- [x] 3 buildings clickable, KES card, sample labels
- [x] 16 sample listings across 14 buildings (11 CBD + 3 Upper Hill)

## Phase 4 — Pipeline  [x] (checkpoint)
Checks: upload stills → job → mock result → player; stills vs video.
- [x] Upload, in-memory queue, mock providers, browser-rendered cut, 3D proxy tab
- [~] Stills vs video is a tab (video above, stills beside), not a draggable overlay slider

## STOP — checkpoint reached. See PROGRESS.md "Waiting on Maurice".

## Phase 4b — Reference UX (added from Maurice's reference site)  [ ]
Acceptance checks (test each in browser, desktop + mobile viewport):
- [x] Hover a building: name label (pins); click: list of available units with prices
- [x] Unit view: floor plan (generated SVG from area, marked sample), photo gallery with tap-to-zoom, video walkthrough, clear "Back to 3D city"
- [x] Day/night comparison slider over the same view
- [~] Touch + mouse: layout tested in a 400px frame (bottom-sheet card); real touch gestures NOT tested on a phone
- [x] Free walkthrough upgrade: in-browser depth-based 2.5D parallax (Depth Anything via transformers.js), Ken-Burns fallback; WebM duration fixed
- [ ] Review generated video against the original photos; trim artifacts (reference tip)
- [~] Day and Night viewed; Night tuned but still rough; Golden/Evening not viewed

## Phase 4c — Commercial data layer (Gemini plan, with fixes)  [x]
- [x] 14 buildings kept; unit listings for Britam, UAP Old Mutual, ICEA, Anniversary; profile-only Times Tower and KICC
- [x] approvedSources allowlist, rateAggregator (+7 passing tests), sync script (partner feeds; portals OFF), types, towers.ts (all sample)
- [x] Cheapest-in-building badge, lease calculator (+16% VAT toggle), source footer, SafeTowerImage + docs/IMAGE_PATHS.md
- [x] Optional Gemini (Nano Banana) still enhancer, mock by default

## Phase 5 — Real AI providers (only once keys are given)  [ ]
Checks: fal video + mesh return a real clip/GLB for one listing; failure shows a clear error; cost note in README.

## Phase 6 — Polish  [ ]
Traffic is already animated. Remaining: cinematic camera paths, city-to-interior transition, presenter mode, 60 fps check, more listings, WASD fly.

## Phase 7 — Blender scripts  [ ]
## Phase 8 — Deploy (Vercel + R2)  [ ]
