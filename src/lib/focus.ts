import { buildings, heroById, listingsFor } from './data';
import { useApp } from './store';

type C = { x: number; z: number; h: number };
let cache: C[] | null = null;
const cents = (): C[] => (cache ??= buildings.filter((b) => (b.h ?? 0) > 30 && b.fp.length > 2).map((b) => ({ x: b.fp.reduce((a, p) => a + p[0], 0) / b.fp.length, z: b.fp.reduce((a, p) => a + p[1], 0) / b.fp.length, h: b.h ?? 0 })));

/** Select a listed building and fly the camera to it, from the compass side with the least taller buildings in the way. */
export function focusBuilding(id: string) {
  const l = heroById(id), has = listingsFor(id), { select, flyTo } = useApp.getState();
  select(id, has[0]?.floor ?? null);
  const xs = l.fp.map((q) => q[0]), zs = l.fp.map((q) => q[1]), span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
  const d = Math.max(300, l.h * 2.6, span * 3.4), cy = l.h * 0.8 + 60, near = cents().filter((c) => Math.hypot(c.x - l.x, c.z - l.z) < d * 1.2 && Math.hypot(c.x - l.x, c.z - l.z) > 25 && c.h > l.h * 0.45);
  let best = 0.8, bestScore = Infinity;
  for (let k = 0; k < 12; k++) {
    const a = 0.8 + (k * Math.PI * 2) / 12, px = l.x + Math.sin(a) * d, pz = l.z + Math.cos(a) * d; let score = 0;
    for (const c of near) { const vx = l.x - px, vz = l.z - pz, t = ((c.x - px) * vx + (c.z - pz) * vz) / (vx * vx + vz * vz); if (t > 0 && t < 1) { const dist = Math.hypot(px + vx * t - c.x, pz + vz * t - c.z); if (dist < 45) score += c.h; } }
    score += Math.abs(Math.sin(a - 0.8)) * 5; // mild preference for the default south-east side
    if (score < bestScore) { bestScore = score; best = a; }
  }
  flyTo({ pos: [l.x + Math.sin(best) * d, cy, l.z + Math.cos(best) * d], target: [l.x, l.h * 0.55, l.z], dur: 1.2 });
}
