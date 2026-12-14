# Decisions and assumptions
- Replaced my schematic city with real OSM footprints (refinement #6). Origin lat -1.2842, lon 36.8205; bbox in `fetch-osm.mjs`.
- Hero buildings matched to OSM by id (Times Tower, ICEA Building, Co-operative Bank House).
- Unknown OSM heights: 9–33 m pseudo-random per building id; heroes use fallback heights.
- Rents ~KES 1,100–1,850/sqm/month are invented plausible sample figures, flagged `sample: true`.
- Mock video = browser-rendered cut (no ffmpeg on this machine); mock mesh = generated sample GLB.
- Only mock and fal providers are implemented; Replicate/ComfyUI/S3 are stubs.
- Presenter mode dropped from the slice (refinement #2: build the product, not the video).
- No push to GitHub: needs the owner's approval and repo URL.
