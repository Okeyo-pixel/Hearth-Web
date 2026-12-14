// Fetch Nairobi CBD building footprints from OpenStreetMap (Overpass) -> src/data/osm-cbd.json
// Data (c) OpenStreetMap contributors, ODbL 1.0 — https://www.openstreetmap.org/copyright
import fs from 'node:fs';
const [S, W, N, E] = [-1.3040, 36.8000, -1.2790, 36.8290]; // CBD + Upper Hill
const ORIGIN = { lat: -1.2842, lon: 36.8205 };               // ~Kenyatta Ave / Moi Ave; scene (0,0)
const mLat = 110574, mLon = 111320 * Math.cos((ORIGIN.lat * Math.PI) / 180);
async function overpass(q) {
const EPS = ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
let res;
for (let i = 0; i < 9; i++) {
  const ep = EPS[i % EPS.length];
  try { res = await fetch(ep, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'hearth-web/0.1 (dev script)' } }); if (res.ok) { const t = await res.text(); try { return JSON.parse(t).elements; } catch { console.log(ep, 'non-JSON reply'); } } else console.log(ep, res.status); } catch (e) { console.log(ep, e.message); }
  await new Promise((r) => setTimeout(r, 3000));
}
throw new Error('Overpass unavailable');
}
const elements = await overpass(`[out:json][timeout:60];way["building"](${S},${W},${N},${E});out geom tags;`);
const hw = await overpass(`[out:json][timeout:60];way["highway"~"^(trunk|primary|secondary|tertiary|residential|unclassified)$"](${S},${W},${N},${E});out geom tags;`);
const toXZ = (p) => [+((p.lon - ORIGIN.lon) * mLon).toFixed(1), +(-(p.lat - ORIGIN.lat) * mLat).toFixed(1)]; // x east, z south
const buildings = elements.filter((e) => e.geometry?.length > 3).map((e) => {
  const t = e.tags, lv = parseFloat(t['building:levels']), h = parseFloat(t.height);
  return { id: e.id, name: t.name, h: !isNaN(h) ? h : !isNaN(lv) ? lv * 3.8 : null, fp: e.geometry.slice(0, -1).map(toXZ) };
});
const roads = hw.filter((e) => e.geometry?.length > 1).map((e) => ({ name: e.tags.name, cls: e.tags.highway, oneway: e.tags.oneway === 'yes', pts: e.geometry.map(toXZ) }));
fs.writeFileSync('src/data/osm-cbd.json', JSON.stringify({ attribution: '© OpenStreetMap contributors (ODbL)', origin: ORIGIN, buildings, roads }));
console.log(buildings.length, 'buildings;', buildings.filter((b) => b.h).length, 'with height/levels;', roads.length, 'road ways');
