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

## Waiting on Maurice
1. Go-ahead and URL for the Hearth-Web GitHub repo (push is not done).
2. Video provider choice: paid fal.ai key, or free local ComfyUI (Wan/SVD)? Phase 5 is blocked on this.
3. Real listings and photos, if you have them (current data is sample).
4. Whether to keep 3 hero buildings or add more.
