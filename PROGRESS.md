# HEARTH progress

## Test results (2026-12-14)
| Check | Result |
|---|---|
| `tsc --noEmit` | pass |
| `next build` | pass (home 338 kB route JS) |
| Dev server, Chrome | city renders; hero tower click → fly-to, floor slab, listing card |
| Upload flow | sample stills → POST /api/jobs → stage `done` → browser renders WebM → player + 3D proxy tab show |

## Bugs found by testing, fixed
- Placeholder SVG had a raw `&` (invalid XML) and was cached by the browser → fixed + no-cache.
- Hero towers rendered near-black (metalness without env map) → metalness 0.05.
- Single still gave a 9 s plan (<15 s) → planner fixed.
- `.next-dev.log` was committed → untracked.

## Self-review per phase (honest, vs original prompt)
| Phase | Score /10 | Notes |
|---|---|---|
| 1 Foundation | 7 | Works; not pushed to GitHub |
| 2 City | 7 | Real OSM data; windows are a repeating texture, flat ground, no 3D landmarks detail, Uhuru Park/Ngong are crude; night/golden not visually verified; no WASD fly |
| 3 Listings | 6 | Only 4 listings / 3 buildings; picking a hero needs a precise click on the right footprint |
| 4 Pipeline | 6 | End to end works with mocks. Video is a pan/zoom cut, not AI; WebM has no duration (seek limited); no overlay slider; fal path untested |

## Known issues
- Click target for hero towers is small from the overview; labels sit above buildings and are easy to mis-click.
- `Hero` heights: ICEA has no OSM height (78 m assumed); Times Tower uses OSM 140 m.
- Next dev overlay showed "1–2 issues" during testing; I did not read its content. Console had no errors.
- Rendering the cut runs in real time and slows in a background tab.
- Not checked: fps, mobile, Firefox/Safari (MediaRecorder codecs).

## Update 2 (after Maurice's answers)
- Done: 14 buildings matched to OSM ids (11 CBD + 3 Upper Hill: Britam, UAP Old Mutual, Rahimtulla), 16 sample listings with `rentBasis: indicative`; OSM bbox extended to Upper Hill (4,307 buildings); bigger invisible click volumes, clickable pins, building list. Tested: tsc pass, list click flies to Britam Tower, real mouse click on ICEA pin opens card.
- `docs/DATA_SOURCES.md` records OSM (ODbL) and the cited rent ranges. Wikidata / Wikimedia Commons not yet used.
- **Push to GitHub: NOT done.** `gh` is not installed, no stored GitHub credentials, and `github.com/Hearth-Web/Hearth-Web` does not exist or is private. I did not guess an account.
- Free video path (depth-based 2.5D parallax via transformers.js, WebM duration fix) not started yet.
- Unchecked: the "OK3YO specs" file Maurice attached to his message did not reach this session, so nothing was saved to memory.
- Known: invisible hit volumes can block clicks on buildings behind them; Upper Hill is ~1.7 km from the home view (use the list).

## Update 3 (reference UX + free video)
Tested in Chrome: tsc pass. Unit view (generated SVG floor plan marked sample, photo gallery with lightbox, units list with prices, Back to 3D city). Free 2.5D parallax walkthrough works end to end with Depth Anything V2 small (quantised) via transformers.js: model downloads from Hugging Face on first use; on this i7 CPU it takes ~20 s per photo plus ~18 s render, and blocks the page while estimating. WebM duration fixed (18 s reported). Day/night slider works after a portal fix. Mobile: 400 px frame test only.
Self-review: parallax on flat sample illustrations warps heavily (real photos untested); depth runs on the main thread (move to a Web Worker); night look is rough (dark ground); no check of generated video vs real photos yet; fps not measured.
Reference page: it is a how-to article about ChatGPT/Higgsfield, not the live app, so visuals were not copied.
Nano Banana (Gemini image model): a Gemini Plus consumer subscription does not give API access to an app. A free Google AI Studio API key may work for image edit/generation within rate limits (unverified here); could be added as an optional provider for cleaning or restyling stills. Not built.

## Update 4 (GitHub + commercial layer)
- Pushed `main` to https://github.com/Okeyo-pixel/Hearth-Web (PUBLIC repo). gh CLI v2.107.0 portable in ~/hearth-tools/gh (checksum verified); signed in as Okeyo-pixel via device code. The winget install was stopped.
- Tests: tsc pass; `npm test` 7/7; `npm run sync` ran (0 offers; 8 robots checks logged; no portal scraped); browser: Britam 3 units, lowest-rate badge, calculator maths verified by hand (KES 1,604,900 net / 1,861,684 with VAT), KICC profile-only with no unit CTA.
- Fixes to the Gemini plan: no real portal named as a source or savings claimed unless collected; scraping off pending terms review; all figures labelled sample.
- Self-review: 7/10. Weak: units for the 4 towers now come from towers.ts while 8 other buildings still use listings.json (two shapes, merged by an adapter); no real partner feed yet; Gemini provider untested (no key); `next build` not re-run after this change; tower hero images are placeholders.

## Waiting on Maurice
0. Gemini key: put it in `.env.local` as GEMINI_API_KEY and set HEARTH_ENHANCE_PROVIDER=gemini (never in chat).
1. GitHub: your exact repo URL (e.g. https://github.com/<user>/Hearth-Web) and a way to authenticate (install `gh` and run `gh auth login`, or have credentials set), then I push.
2. Re-send the OK3YO specs as text here (the attachment did not arrive).
1. Go-ahead and URL for the Hearth-Web GitHub repo (push is not done).
2. Video provider choice: paid fal.ai key, or free local ComfyUI (Wan/SVD)? Phase 5 is blocked on this.
3. Real listings and photos, if you have them (current data is sample).
4. Whether to keep 3 hero buildings or add more.

## Style brief progress (docs/STYLE_BRIEF.md)
- **Item 1 done** (plain massing + sparse seeded night windows). Checked in Chrome on this Iris Xe PC: day 45 fps, night 58 fps (3 s probe, 1536 px window). Self-review vs "Done when": met. Weak: night ground/roads invisible until items 3–4; window lines are thin; parapets skipped (rooftop boxes only on >35 m buildings). Browser overlay shows "2 issues": to inspect in item 9.
- **Item 2 done (approximate)**: procedural low-poly KICC (ribbed terracotta drum, flared crown, helipad, cone-roof amphitheatre), Times Tower (teal glass + concrete bands), Britam (tapering glass prism, pyramid top), UAP Old Mutual (stepped crown + spire), aligned to OSM footprints; each far under 15k tris. Checked visually in Chrome (screens of KICC, Times, Britam; UAP not viewed). Self-review: shapes follow the brief's notes only; NOT verified against photos (I have none): a Nairobi resident should check. Glass reflects a local studio environment until item 3. Teleposta/Anniversary/ICEA still plain massing.
- **Item 3 done**: continuous time model (keyframes 07:00/12:00/17:30/19:00/22:00, smooth interpolation), gradient sky dome, FogExp2 .00035 tinted to the horizon, sun with camera-fitted shadow map + separate moon light, CC0 Poly Haven HDRIs (day/dusk/night, swapped with a fade), post: SMAA + ACES tone mapping, Bloom only at night, N8AO only when `quality==='high'` (no UI yet). Checked in Chrome (golden, night, day screenshots). **FPS on this Iris Xe PC: 41–43** (3 s probe, 1536 px) vs 50–60 target: below target; item 7 (adaptive DPR / PerformanceMonitor) must fix. Self-review: shadows are subtle from the default high camera; no sunrise/dusk screenshots viewed; time slider UI comes with item 6 (buttons set 12/17.5/19/22 h for now).
- **Item 4 done**: OSM parks (93 areas incl. Uhuru Park, Central Park, Jeevanjee Gardens) + 361 mapped trees (`scripts/fetch-osm-green.mjs` -> `src/data/osm-green.json`), pavements, lane lines on Uhuru Hwy / Kenyatta / Moi / Haile Selassie, ~4.5k instanced trees (OSM + roadside + park scatter, skipping building footprints), streetlight dots at night; all dim at night. Chrome check: day 40 fps, night 47 fps. Self-review: streetlights were sub-pixel from the overview (enlarged, not re-viewed); trees are one colour family; no car-light streaks yet; pavement strip is under all non-trunk roads, so narrow lanes look wide.
- **Item 5 done**: drei CameraControls (smooth damping, dolly-to-cursor, polar limits, never below ground), landing shot = low golden-hour view from Upper Hill toward the CBD skyline (fov 38), eased fly-to 1.2 s, "Skyline" button returns home, very slow idle drift until first interaction. Checked: landing screenshot, Britam fly-to + card. Self-review: the landing shot is close to the ground and sees mostly trees/low blocks in the foreground, so the skyline is not yet dramatic, and camera position needs tuning (e.g. higher/further); the card still opens as a side panel until item 6.
- **Item 6 done (desktop checked, phone not re-tested)**: Inter + Barlow Condensed via next/font; light-glass chrome (wordmark, Skyline/Explore/Day-night/settings/fullscreen pills, bottom time capsule with play + slider, zoom capsule, hotspots = ring + accent dot with hover name pill, Explore sheet replacing the always-open list, big building name, light listing card, single small sample-data footer line instead of yellow badges, settings popover with Fast/Rich quality toggle driving N8AO). Phone: bottom sheets via CSS only: untested in a real phone/iframe. Not done: media card restyle for UnitView (still dark), rows-per-office list in selected view (units are in the card).
- **Item 7 done (partly measured)**: DPR 1.5 with PerformanceMonitor (drops DPR to 1 and quality to Fast on decline) + AdaptiveDpr; landmarks lazy-loaded (plain massing shown until the chunk arrives); loading veil until the first HDRI is ready. Measured on Iris Xe at 1536 px: **58 fps** (DPR fell to 1 by itself). Counted over 2 animation frames: 110 draw calls and ~727k triangles in total, i.e. roughly <=110 calls and ~360k tris per frame (the 2-frame split is an estimate; incl. shadow pass): at/just above the 300k-tri target. Not done: a precise per-frame count, trimming trees/landmark tris, reducing shadow-pass cost.
- **Item 9 done**: WebGL detection + error boundary around the 3D scene; fallback = static SVG skyline + building list with sample rents (`?nogl=1` forces it for QA; verified in Chrome). `next build` passes. Console: dev-only React message "Attempted to synchronously unmount a root while React was already rendering" (R3F canvas unmount in dev; not seen as a crash; not reproduced on the live site). I could NOT reproduce the live-site "Application error" locally; root cause unconfirmed: likely no WebGL in that cloud browser (now handled) - check the Vercel deployment once it redeploys. Brief flash of bare chrome before WebGL detection resolves.
- **Item 8 (Google 3D Tiles) NOT started**: waiting on Maurice's go-ahead (may need billing).

## Round 2 (Maurice's live-site feedback)
- **R2-1 atmosphere/contrast done**: fog .00035 -> .00009 (light haze), ground now its own darker earth tone (dims at night), building palette widened to 8 tones. Checked golden hour only; day and night not re-viewed.
- **R2-2 surroundings done**: ~2.6k instanced low-detail filler blocks (invented, not real buildings) ring the OSM extract out to ~7 km so the city reaches the horizon; Ngong ridge kept.
- **R2-3 camera partly done**: landing shot raised (-560, 300, 1480 -> CBD); selected-building distance now scales with height and footprint. Not yet viewed for every tower.
- Still to do this round: facades (4), real CC photos + credits page (5), UI overlaps/hotspot clustering/phone test (6), optional Google 3D tiles wiring (7).
- **R2-4 facades done (subtle)**: shader adds per-building floor height, floor lines / ribbon windows / mullion grid (3 styles by seed) on mid/high-rise walls; orange floor band is now a faint 16% outline-tint. At overview distance the lines are only 1-2 px and barely visible (aliasing); clearer when zoomed in. Selected building now framed whole (Teleposta checked).
- **R2-5 photos done (5 of 14 towers)**: Wikimedia Commons CC BY-SA photos for KICC, Times Tower (a skyline shot, not just the tower), Teleposta, Britam, UAP Old Mutual in `public/images/towers/<slug>/hero.jpg`; credits in `src/data/photo-credits.json`, shown under each photo and on `/credits` (linked from footer). `scripts/fetch-photos.mjs` only accepts CC0 / CC BY / CC BY-SA / PD. A wrong match (Rotary clock tower for Anniversary Towers) was rejected by hand; ICEA/Anniversary and the other towers have no photo yet (Commons search was busy/empty), so they show a quiet placeholder. I looked at Teleposta, UAP and Times photos: **they show my models are off**: Teleposta = twin brown fluted towers on a podium; UAP = beige stone shaft, red-brown base, white pyramid top; Times Tower = grey-beige slab, not teal. Shapes NOT yet corrected. Pinterest not used.
- R2-6 partial: card close button/photo overlap fixed, zoom capsule hidden while a building is selected (no overlap with panel). Hotspot clustering and phone-width test still to do. R2-7 (Google 3D tiles wiring) not started.
- **R2 landmark shapes redone from Commons photos**: KICC = straight cylinder of pale-pink balcony bands + dark glazing, dark flying-saucer helipad, dark cone-roof plenary hall (the earlier 'KICC' photo was actually the Hilton: replaced with a CC0 photo); Times Tower = grey-beige punched-window slab (matches photo beside KICC); Teleposta = twin brown fluted towers (taller has mast) on a balconied podium (new model); Britam = grey-green tapering shaft + tall mast; UAP = beige stone shaft with setbacks, red-brown base, glass strip, white pyramid cap + spire (cap not seen in frame). Anniversary Towers photo added (CC BY 4.0, a group shot; no model yet). ICEA: no photo found on Commons. Frame rate with a landmark selected: 50 fps (1536 px, Iris Xe). Limits: heights/footprints come from OSM; Britam's V-bracing and fine details are omitted; only 5 landmarks are modelled.
- Still open: hotspot clustering, phone-width test, Google 3D tiles wiring (CESIUM_ION_TOKEN, off by default).
- **R2b (Maurice's latest screenshots; I could not see them, so I worked from his words + my own checks)**: time control is now a Morning/Day/Golden hour/Evening/Night dropdown + slider, **no autoplay** (play button removed); presets made more distinct (Day: high white sun, blue sky; Golden: low orange sun, lower ambient). One unit everywhere: KES per sqm/month, with a Settings toggle for sqft (ICEA rows no longer say sqft all-in). Selection: orange tint cut to a faint glow, floor shown as a thin band. Wordmark has a frosted backing. Streetlights smaller/softer. Checked in Chrome: Day picker + wordmark only; not yet viewed: evening, night, selected ICEA.
- **Not done yet**: filler blocks as street-grid low city + hide ground edge, KICC framing check, varied night windows, softer trees with trunks, hotspot clustering, phone-width test, Google 3D tiles mode.

## Round 3 (Maurice: "do them all")
- **A realism**: window areas now glossy glass (env-map reflections, per-building blue/green/bronze tint), spandrel/slab edges, roof clutter (plant rooms, water tanks, masts), soft PCF shadows, warmer ground, optional N8AO in 'Rich' quality, bloom at night. Still stylised massing: no real facade photos/textures; true photorealism needs the 3D-tiles route.
- **B filler**: invented low city on a rotated street grid, thinning with distance, dims at night; ground plane 40 km, fog .00016 so no visible edge.
- **C**: KICC/any selection now picks the compass side with the fewest taller buildings in the way; floor band much subtler; night windows vary per window (warm/cool, brightness).
- **D trees**: ~2.8k muted flat-shaded crowns on trunks, fewer along roads.
- **E**: hotspot clustering (count dot, click to zoom in); phone: one row of buttons (Day/night compare hidden on phone), wordmark backed; HDRIs load one at a time, current one first. Phone width NOT yet tested.
- Live site already contains the time picker (checked: page HTML has it); Maurice's screenshots predate that deploy.
- **FPS on this PC (1536 px, Iris Xe, DPR auto-dropped to 1): golden 35, day 41, evening 45; ~600k tris incl. shadow pass: below the 50-60 target.**
- **F Google 3D tiles mode (written, UNTESTED with a real token)**: `src/components/Tiles3D.tsx` (3d-tiles-renderer + CesiumIonAuthPlugin asset 2275207 + Draco + ReorientationPlugin at the scene origin), `/api/tiles-config` returns a token only if `CESIUM_ION_TOKEN` is set in `.env.local`; Settings then shows 'Photoreal 3D (Google)' On/Off, and the custom city hides while it is on (hotspots stay). Off and invisible with no token (checked: `{enabled:false}`). Maurice must create the Cesium token himself and confirm Nairobi coverage; the token is sent to the browser (restrict it to the site URL). Google attribution text shown while on.
- Phone width (400 px iframe): one row of buttons, wordmark backed, time capsule fits. Not tested on a real phone.
- `next build` passes. Dev server stopped (was mine, PID 18224).
- Not checked by me this round: Night view and a selected ICEA after the changes; Evening, Day, Golden viewed.

## Round 3 follow-up check
- Night view and selected ICEA viewed in Chrome (dev server): night windows vary and read well; selected tint is still fairly strong on ICEA at night.
- Fixed: lease calculator now follows the sqm/sqft toggle (it always showed sqft). Typecheck passes; calculator change not re-viewed in browser.

## Photoreal 3D (Google) tested with a real token
- Token saved to .env.local (git-ignored) as CESIUM_ION_TOKEN; tiles load (Cesium ion asset 2275207 -> tile.googleapis.com, HTTP 200).
- Bug fixed: tiles were anchored at ellipsoid height 0 but Nairobi is ~1,650 m up, so the real city floated above the camera (blank orange view). Anchor height now 1650 (`ORIGIN_HEIGHT` in Tiles3D.tsx); may need small tuning.
- Result: real photogrammetry 3D of Nairobi CBD shows; 59 fps (3 s probe, Iris Xe, ~1074 px viewport, Skyline view). Overlay hotspots still use OSM heights, so a few may not sit exactly on rooftops. Live site NOT yet updated: needs CESIUM_ION_TOKEN in Vercel (Vercel CLI not installed/signed in here).

## Zoom fix in Photoreal 3D mode
- Cause found by measurement (headless Chrome, SwiftShader): wheel/pinch did reach the controls, but with tiles On, zoom-to-cursor aimed at sky/horizon dragged the orbit pivot into mid-air (y ~ 270) and zoom then stalled at minDistance. Fly-to also kept overriding user input.
- Fix (Scene.tsx; the app uses drei CameraControls, not OrbitControls): in tiles mode the pivot is clamped to y 0..150 (scene origin is already at Nairobi ground via ORIGIN_HEIGHT 1650, so local ground is y ~ 0, NOT 1650); maxDistance 8000 with tiles (2600 without), minDistance 40; any wheel/pointer/touch/key cancels a running fly-to; canvas wrapper has touch-action:none. HUD wrappers were already pointer-events-safe (nothing covers the canvas).
- Tested headless (desktop 1280x800, phone 390x780 with CDP pinch), tiles on/off, building selected/not: wheel in/out and pinch change distance; scroll mid-fly stays put. Not tested: real GPU, real touchscreen/trackpad, live site after deploy.

## Studio 3D / Google 3D toggle
- Top-nav pill "Studio 3D | Google 3D" replaces the Settings On/Off row. Studio is the default; the pill is hidden when no CESIUM_ION_TOKEN is configured (checked with the token blanked). On phones it sits on its own row under the buttons.
- Studio 3D = the existing procedural city. For each of the 6 hero towers, `GlbTower` (src/components/GlbTower.tsx) probes `/models/<slug>.glb` with a HEAD request and, if present, loads it with `useGLTF` (Draco decoder from gstatic); a missing file, 404, or load error falls back to today's procedural tower. No .glb exists yet, so Studio looks exactly as before (a 404 per slug shows in the browser console: expected).
- Slugs (hero id -> file): kicc, times-tower, britam-tower, uap-tower -> `uap-old-mutual`, anniversary-towers, icea-building.
- **Spec for each .glb (to be made later, none generated or downloaded):** one file per tower, glTF binary, Draco-compressed (meshopt/KHR_draco_mesh_compression); <= 1.5 MB each, <= 15k triangles (<= 8k preferred), <= 3 materials, no textures larger than 1024 px (prefer vertex colours / one small atlas), no lights or cameras. Units = metres, +Y up, +X east, +Z south (same as the city). Origin = footprint centroid at ground level (y = 0), model sits on y >= 0, real height matches the hero's OSM height (`h`), rotated to match the OSM footprint (the app adds no rotation or scale). Windows: use emissive-capable materials if night lit windows are wanted; otherwise they will look unlit at night.
- Tested (headless Chrome): pill visible and Studio default at 1280 and 390 px; switching both ways; wheel zoom works in both modes. Not tested: loading a real .glb (none exists; deliberately not generated), real GPU/phone.

## Default view = Google 3D
- With a Cesium token configured the site opens in Google 3D; a user's choice is remembered per browser (localStorage `hearth-view`). With no token: Studio 3D, no pill (unchanged). Checked headless: first visit opens Google 3D, choosing Studio persists across reload, switching back works, zoom works. Not checked: real GPU / phone, load time of tiles on first visit on slow connections.

## Google 3D fixes (blur, orange wash, black horizon shape, blank Explore button)
- **Findings (measured in Chrome on the Iris Xe PC):** Google's tiles around KICC contain NO building geometry. Leaf tiles (depth 25, no children, geometric error 2 m) have ~100-150 triangles and nothing rises above ~10 m: it is satellite imagery draped on terrain. So detail settings cannot make towers appear; the loader was already refining to the deepest data, it just stopped early on screen-space error (default 16 px; Google's plugin sets 20).
- **Sharper:** `errorTarget` 12 far / 5 mid (<900 m from the orbit pivot) / 2 near (<450 m, e.g. a selected building); own-size LRU cache (0.5-0.8 GiB, 6-12k tiles), 12 downloads per origin, 4 parses, anisotropy 8. Cost: more tiles (~600 visible at the home view); dev-mode fps at home was ~20 with error 8, error 12 is lighter; not re-measured in a production build.
- **Towers:** since the tileset has no buildings, Google mode now draws the real-height OSM towers (OSM height >= 28 m, `TOWER_MIN_H` in City.tsx) and the hero towers (KICC landmark, etc.) as massing standing on the imagery. Everything else of the custom city (street grid, trees, ground, filler) stays hidden. `ORIGIN_HEIGHT` 1650 -> 1658: measured tile ground sat ~8 m above y=0.
- **Orange wash:** tile materials were MeshStandard lit by the golden-hour sun + orange ambient + env map on top of already-baked sun. Now unlit MeshBasicMaterial with a light sun-coloured tint (18 %) that dims at night; fog density 0.00005 in Google mode (0.00016 in Studio).
- **Black shape:** reproduced when zoomed far out (camera ~9.4 km from origin): the 9 km sky dome was fixed at the origin so the camera left it and the black clear colour showed. Dome now follows the camera (radius 12000, inside far=16000) and the clear colour tracks the horizon colour. Not the Ngong Hills (they are ~22 km away, beyond the far plane).
- **Explore button:** `button.pill:hover:not(:disabled)` (white background) out-ranked `button.pill.on` (white text), so hovering the open Explore button gave white on white. Hover rule now excludes `.on`.
- Debug handles: `window.__hearthTiles` (TilesRenderer), `__hearthCam`, `__hearthGL`.
- Not checked: phone, Studio 3D after the dome change (the dome is shared), a production-build fps number.

## WebGL start-up hardening + Google 3D isolation + interactive fallback
- **Context creation:** react-three-fiber defaults to `powerPreference: 'high-performance'` (HEARTH's own code never set it); the Canvas now passes `powerPreference: 'default'` (checked live: `getContextAttributes().powerPreference === 'default'`). three r170 only requests `webgl2` (WebGLRenderer.js: no WebGL1 path), so a browser with WebGL1 only cannot run the scene whatever we do; the pre-flight (`hasWebGL`) still accepts webgl2 OR webgl and the scene's boundary reports three's real error message.
- **Pre-flight:** every probe context is released with `WEBGL_lose_context` (40 probes in a row left the real scene context alive).
- **Google 3D isolation:** `Tiles3D` is wrapped in its own `Guard` (Fallback.tsx). Render/effect errors, a failed tileset load (`load-error` with no tile), a frame-callback exception, or `webglcontextlost` all switch Google 3D off (`tiles.on=false`, `tiles.error` set) and show a dismissable notice; Studio 3D keeps rendering. Clicking the pill again retries. Tested: simulated tiles crash on mount (temporary throw, removed) and a simulated context-loss event.
- **Fallback rows:** each office row is a button that calls `select(id, firstFloor)`; the no-WebGL page now also renders `ListingCard` and `UnitView`, so rates, specs and the floor-plan view work without WebGL. UnitView's 3D-proxy canvas is guarded too. Tested with `?nogl`.
