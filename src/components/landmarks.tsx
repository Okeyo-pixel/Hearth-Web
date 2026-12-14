'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Hero } from '@/lib/types';

/** Minimum-area oriented bounding box of a footprint (points relative to centroid). Returns local-frame size, centre and y-rotation. */
export function orientedBox(fp: [number, number][]) {
  let best = { area: Infinity, w: 0, d: 0, cx: 0, cz: 0, rot: 0 };
  for (let deg = 0; deg < 90; deg += 2) {
    const th = (deg * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of fp) { const u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const area = (u1 - u0) * (v1 - v0);
    if (area < best.area) { const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2; best = { area, w: u1 - u0, d: v1 - v0, cx: cu * c - cv * s, cz: cu * s + cv * c, rot: -th }; }
  }
  return best;
}
const polyArea = (fp: [number, number][]) => Math.abs(fp.reduce((a, p, i) => { const q = fp[(i + 1) % fp.length]; return a + (p[0] * q[1] - q[0] * p[1]); }, 0)) / 2;

const TILE_X = 3.6, TILE_Y = 3.5;

/** Box with metre-scaled UVs (side faces only). Origin at base centre. */
function slab(w: number, h: number, d: number, y0 = 0) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, y0 + h / 2, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute, span = [d, d, 0, 0, w, w];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; if (f === 2 || f === 3) uv.setXY(i, 0.01, 0.99); else uv.setXY(i, (uv.getX(i) * span[f]) / TILE_X, (uv.getY(i) * h + y0) / TILE_Y); }
  return g;
}
/** Tapering prism: width/depth scale shrinks over the top `taperFrom..1` of its height, capped with a shallow pyramid. */
function loft(w: number, d: number, h: number, taperFrom: number, topScale: number, segs = 14) {
  const pos: number[] = [], uvs: number[] = [], idx: number[] = [];
  const sc = (t: number) => (t <= taperFrom ? 1 : 1 - (1 - topScale) * Math.pow((t - taperFrom) / (1 - taperFrom), 1.4));
  const ring = (t: number) => { const s = sc(t), y = t * h; return [[-w / 2 * s, y, -d / 2 * s], [w / 2 * s, y, -d / 2 * s], [w / 2 * s, y, d / 2 * s], [-w / 2 * s, y, d / 2 * s]]; };
  for (let i = 0; i < segs; i++) {
    const a = ring(i / segs), b = ring((i + 1) / segs);
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4, base = pos.length / 3, len = Math.hypot(a[k2][0] - a[k][0], a[k2][2] - a[k][2]);
      pos.push(...a[k], ...a[k2], ...b[k2], ...b[k]);
      uvs.push(0, a[k][1] / TILE_Y, len / TILE_X, a[k][1] / TILE_Y, len / TILE_X, b[k][1] / TILE_Y, 0, b[k][1] / TILE_Y);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const top = ring(1), apex = pos.length / 3; pos.push(0, h + h * 0.035, 0); uvs.push(0.01, 0.99);
  for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4, base = pos.length / 3; pos.push(...top[k], ...top[k2]); uvs.push(0.01, 0.99, 0.01, 0.99); idx.push(base, base + 1, apex); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Lathe-style fluted cylinder from a (radius, y) profile; `ribs` flutes of depth `amp`. */
function ribbed(profile: [number, number][], ribs: number, amp: number, seg = 48) {
  const pos: number[] = [], idx: number[] = [];
  profile.forEach(([r, y]) => { for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, rr = r * (1 + amp * Math.cos(a * ribs)); pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr); } });
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

const concrete = new THREE.MeshStandardMaterial({ color: '#CFC8BB', roughness: 0.85, metalness: 0 });

/** Small repeating canvas pattern, used as a colour map with metre-scaled UVs. */
function pattern(draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; draw(g);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Punched-window facade: wall colour with a recessed dark window in each 3.6 x 3.5 m tile. */
const windowGrid = (wall: string, win: string) => pattern((g) => { g.fillStyle = wall; g.fillRect(0, 0, 64, 64); g.fillStyle = win; g.fillRect(8, 16, 48, 32); });
/** Vertical fins with dark glazing between (Teleposta-style). */
const finGrid = (fin: string, glaze: string) => pattern((g) => { g.fillStyle = glaze; g.fillRect(0, 0, 64, 64); g.fillStyle = fin; g.fillRect(0, 0, 14, 64); g.fillStyle = '#00000022'; g.fillRect(0, 58, 64, 6); });
/** Horizontal bands: pale balcony slab + dark glazing (KICC). */
const bandMap = (band: string, glaze: string) => pattern((g) => { g.fillStyle = glaze; g.fillRect(0, 0, 64, 64); g.fillStyle = band; g.fillRect(0, 34, 64, 30); });
const std = (color: string, map?: THREE.Texture, rough = 0.85) => new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : color, map, roughness: rough, metalness: 0, side: THREE.DoubleSide });
const scaleUV = (g: THREE.BufferGeometry, su: number, sv: number) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return g; };

export const hasLandmark = (id: string) => ['kicc', 'times-tower', 'britam-tower', 'uap-tower', 'teleposta-towers'].includes(id);
type Group = { geos: THREE.BufferGeometry[]; mat: THREE.Material; uv?: boolean };

/** Procedural low-poly landmark (<15k tris each), shaped from Wikimedia Commons reference photos. Origin = footprint centroid. */
export function LandmarkModel({ hero }: { hero: Hero }) {
  const built = useMemo(() => {
    const ob = orientedBox(hero.fp), h = hero.h, w = ob.w, d = ob.d, G: Group[] = [];
    const box = (ww: number, hh: number, dd: number, x = 0, y = 0, z = 0) => slab(ww, hh, dd, y).translate(x, 0, z);
    if (hero.id === 'kicc') {
      // Straight cylinder of pale pink balcony bands and dark glazing, glazed top band, wide dark flying-saucer helipad (photo: Commons, CC0)
      const R = Math.min(Math.sqrt(polyArea(hero.fp) / Math.PI), 16) || 13, shaftH = h * 0.86;
      const shaft = scaleUV(new THREE.CylinderGeometry(R, R, shaftH, 48, 1, true).translate(0, shaftH / 2, 0), 6, shaftH / 3.4);
      G.push({ geos: [shaft], mat: std('#fff', bandMap('#D9A8A0', '#3C4348'), 0.8), uv: true });
      G.push({ geos: [new THREE.CylinderGeometry(R * 0.98, R * 0.98, h * 0.05, 40).translate(0, shaftH + h * 0.025, 0), new THREE.CylinderGeometry(R, R, 0.8, 40).translate(0, 0.4, 0)], mat: std('#58666E', undefined, 0.3) });
      G.push({ geos: [new THREE.CylinderGeometry(R * 1.5, R * 1.02, h * 0.06, 40).translate(0, shaftH + h * 0.05 + h * 0.03, 0), new THREE.CylinderGeometry(R * 1.12, R * 1.12, 3.2, 32).translate(0, shaftH + h * 0.11 + 1.6, 0)], mat: std('#3D3F42') });
      G.push({ geos: [new THREE.ConeGeometry(R * 2.7, 14, 32).translate(R * 4.4, 22 + 7, 0), new THREE.CylinderGeometry(R * 2.3, R * 2.5, 22, 32).translate(R * 4.4, 11, 0)], mat: std('#6B5A4C') }); // plenary hall drum + cone
      G.push({ geos: [new THREE.BoxGeometry(R * 2.6, 9, R * 2.2).translate(-R * 3.4, 4.5, 0)], mat: concrete });
      return { G, ob: { ...ob, cx: 0, cz: 0, rot: 0 } };
    }
    if (hero.id === 'times-tower') { // grey-beige slab with punched windows, lower podium, roof plant (photo shows it beside KICC)
      G.push({ geos: [slab(w * 0.96, h, d * 0.96)], mat: std('#fff', windowGrid('#A9ACA3', '#4F5C5E'), 0.7), uv: true });
      G.push({ geos: [box(w * 1.05, 9, d * 1.05), box(w * 0.55, 5, d * 0.55, 0, h)], mat: concrete });
      return { G, ob };
    }
    if (hero.id === 'teleposta-towers') { // twin fluted towers (taller one with mast) on a six-storey balconied podium
      const fin = finGrid('#C7A56D', '#3A352E');
      G.push({ geos: [box(w * 0.46, h, d * 0.72, -w * 0.22, 0, 0), box(w * 0.4, h * 0.72, d * 0.72, w * 0.26, 0, 0)], mat: std('#fff', fin, 0.8), uv: true });
      G.push({ geos: [box(w * 1.04, 22, d * 1.04)], mat: std('#fff', bandMap('#B59B78', '#3A352E'), 0.85), uv: true });
      G.push({ geos: [box(1.2, 26, 1.2, -w * 0.3, h, 0), box(w * 0.5, 3, d * 0.78, -w * 0.22, h)], mat: std('#7E8386') });
      return { G, ob };
    }
    if (hero.id === 'britam-tower') { // rounded-rectangle shaft tapering in, grey-green glass, tall mast
      G.push({ geos: [loft(w * 0.96, d * 0.96, h, 0.3, 0.8)], mat: std('#fff', windowGrid('#8F9B98', '#46585C'), 0.3), uv: true });
      G.push({ geos: [box(w * 1.05, 10, d * 1.05)], mat: concrete });
      G.push({ geos: [new THREE.CylinderGeometry(0.6, 1.1, h * 0.18, 8).translate(0, h * 1.035 + h * 0.09, 0), new THREE.CylinderGeometry(2.2, 2.2, h * 0.05, 8).translate(0, h * 1.12, 0)], mat: std('#6E7E82') });
      return { G, ob };
    }
    // uap-tower: beige stone shaft with punched windows, red-brown base, setbacks, white pyramid cap + spire
    G.push({ geos: [box(w * 0.94, h * 0.66, d * 0.94, 0, h * 0.12, 0), box(w * 0.78, h * 0.12, d * 0.78, 0, h * 0.78, 0), box(w * 0.56, h * 0.07, d * 0.56, 0, h * 0.9, 0)], mat: std('#fff', windowGrid('#CDBFA4', '#5A5C58'), 0.8), uv: true });
    G.push({ geos: [box(w * 1.02, h * 0.12, d * 1.02)], mat: std('#fff', windowGrid('#7A4A3C', '#33261F'), 0.85), uv: true });
    G.push({ geos: [box(w * 0.16, h * 0.62, 1.2, 0, h * 0.13, d * 0.47)], mat: std('#6F95A0', undefined, 0.2) });
    G.push({ geos: [new THREE.ConeGeometry(Math.hypot(w, d) * 0.3, h * 0.06, 4).rotateY(Math.PI / 4).translate(0, h * 0.97 + h * 0.03, 0)], mat: std('#F2F2EE') });
    G.push({ geos: [new THREE.CylinderGeometry(0.35, 0.7, h * 0.08, 8).translate(0, h * 1.03 + h * 0.04, 0)], mat: std('#C9CCCE') });
    return { G, ob };
  }, [hero]);
  const meshes = useMemo(() => built.G.map((x) => { const m = mergeGeometries(x.geos.map((g) => { const n = g.index ? g.toNonIndexed() : g.clone(); if (!x.uv) n.deleteAttribute('uv'); return n; }), false); if (!m) console.error('HEARTH: landmark merge failed', hero.id); return { geo: m, mat: x.mat }; }), [built, hero.id]);
  const { ob } = built;
  return (
    <group position={[ob.cx, 0, ob.cz]} rotation={[0, ob.rot, 0]}>
      {meshes.map((m, i) => m.geo && <mesh key={i} geometry={m.geo} material={m.mat} castShadow receiveShadow />)}
    </group>
  );
}
