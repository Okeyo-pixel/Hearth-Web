// Parks, grass and mapped trees -> src/data/osm-green.json. Data (c) OpenStreetMap contributors, ODbL.
import fs from 'node:fs';
const [S, W, N, E] = [-1.3040, 36.8000, -1.2790, 36.8290];
const ORIGIN = { lat: -1.2842, lon: 36.8205 };
const mLat = 110574, mLon = 111320 * Math.cos((ORIGIN.lat * Math.PI) / 180);
const toXZ = (p) => [+((p.lon - ORIGIN.lon) * mLon).toFixed(1), +(-(p.lat - ORIGIN.lat) * mLat).toFixed(1)];
const EPS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
async function overpass(q) {
  for (let i = 0; i < 8; i++) {
    try { const r = await fetch(EPS[i % EPS.length], { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'hearth-web/0.1 (dev script)' } });
      if (r.ok) { const t = await r.text(); try { return JSON.parse(t).elements; } catch { console.log('non-JSON reply'); } } else console.log(r.status); } catch (e) { console.log(e.message); }
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error('Overpass unavailable');
}
const bbox = `(${S},${W},${N},${E})`;
const areas = await overpass(`[out:json][timeout:60];(way["leisure"~"^(park|garden|recreation_ground)$"]${bbox};way["landuse"~"^(grass|recreation_ground)$"]${bbox};);out geom tags;`);
const trees = await overpass(`[out:json][timeout:60];node["natural"="tree"]${bbox};out;`);
const parks = areas.filter((e) => e.geometry?.length > 3).map((e) => ({ name: e.tags?.name, fp: e.geometry.slice(0, -1).map(toXZ) }));
fs.writeFileSync('src/data/osm-green.json', JSON.stringify({ attribution: '© OpenStreetMap contributors (ODbL)', parks, trees: trees.map(toXZ) }));
console.log(parks.length, 'park/grass areas;', parks.filter((p) => p.name).map((p) => p.name).slice(0, 8).join(', '), ';', trees.length, 'mapped trees');
