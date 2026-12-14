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

/** Glass mullion/spandrel pattern; UVs are in metres/(tile size) so lines keep real scale. */
function glassTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#9aa7ae'; g.fillRect(0, 0, 2, 64); g.fillRect(0, 60, 64, 4);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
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
const terracotta = new THREE.MeshStandardMaterial({ color: '#B97C5A', roughness: 0.7, metalness: 0, side: THREE.DoubleSide });
function glassMat(color: string, map: THREE.Texture) { return new THREE.MeshPhysicalMaterial({ color, map, metalness: 0.1, roughness: 0.12, envMapIntensity: 1.4, clearcoat: 0.6, side: THREE.DoubleSide }); }

export const hasLandmark = (id: string) => ['kicc', 'times-tower', 'britam-tower', 'uap-tower'].includes(id);

/** Procedural low-poly landmark (<15k tris each). Placed in the hero's local frame (origin = footprint centroid). */
export function LandmarkModel({ hero }: { hero: Hero }) {
  const parts = useMemo(() => {
    const ob = orientedBox(hero.fp), tex = glassTexture(), h = hero.h;
    const glass: THREE.BufferGeometry[] = [], conc: THREE.BufferGeometry[] = [], terra: THREE.BufferGeometry[] = [];
    let gColor = '#6F95A0';
    if (hero.id === 'kicc') {
      const R = Math.min(Math.sqrt(polyArea(hero.fp) / Math.PI), 16) || 13;
      terra.push(ribbed([[R * 0.98, 0], [R, h * 0.5], [R * 0.96, h * 0.74], [R * 1.5, h * 0.84], [R * 1.62, h * 0.9], [R * 1.5, h * 0.95]], 20, 0.05));
      conc.push(new THREE.CylinderGeometry(R * 1.45, R * 1.45, 1.2, 40).translate(0, h * 0.95 + 0.6, 0));            // helipad deck
      conc.push(new THREE.CylinderGeometry(R * 0.5, R * 0.5, 0.15, 24).translate(0, h * 0.95 + 1.3, 0));            // helipad marking disc
      const amp = new THREE.CylinderGeometry(R * 2.3, R * 2.5, 18, 32, 1).translate(R * 4.2, 9, 0); terra.push(amp); // amphitheatre drum
      conc.push(new THREE.ConeGeometry(R * 2.7, 16, 32).translate(R * 4.2, 18 + 8, 0));                               // cone roof
      conc.push(new THREE.BoxGeometry(R * 2.4, 10, R * 2.0).translate(-R * 3.4, 5, 0));                               // low podium block
      return { conc, glass, terra, ob: { ...ob, cx: 0, cz: 0, rot: 0 }, tex, gColor };
    }
    if (hero.id === 'times-tower') {
      gColor = '#5E8A8A';
      glass.push(slab(ob.w * 0.94, h, ob.d * 0.94));
      for (let y = 6; y < h - 2; y += 11) conc.push(slab(ob.w, 1.1, ob.d, y));                                          // horizontal concrete bands
      conc.push(slab(ob.w * 1.04, 8, ob.d * 1.04)); conc.push(slab(ob.w * 0.5, 4, ob.d * 0.5, h)); // podium + roof plant
    } else if (hero.id === 'britam-tower') {
      gColor = '#5E7C8C';
      glass.push(loft(ob.w * 0.96, ob.d * 0.96, h, 0.55, 0.62)); conc.push(slab(ob.w * 1.05, 10, ob.d * 1.05));
    } else { // uap-tower: glass shaft + stepped crown + spire
      gColor = '#7896A3';
      glass.push(slab(ob.w * 0.94, h * 0.9, ob.d * 0.94)); glass.push(slab(ob.w * 0.66, h * 0.07, ob.d * 0.66, h * 0.9)); glass.push(slab(ob.w * 0.38, h * 0.05, ob.d * 0.38, h * 0.97));
      conc.push(slab(ob.w * 1.04, 9, ob.d * 1.04)); conc.push(new THREE.CylinderGeometry(0.5, 0.9, 16, 8).translate(0, h * 1.02 + 8, 0));
    }
    return { conc, glass, terra, ob, tex, gColor };
  }, [hero]);
  const gm = useMemo(() => glassMat(parts.gColor, parts.tex), [parts]);
  const merged = (a: THREE.BufferGeometry[], keepUv = false) => {
    if (!a.length) return null;
    const m = mergeGeometries(a.map((g) => { const n = g.index ? g.toNonIndexed() : g.clone(); if (!keepUv) n.deleteAttribute('uv'); return n; }), false);
    if (!m) console.error('HEARTH: landmark geometry merge failed');
    return m;
  };
  const g1 = useMemo(() => merged(parts.glass, true), [parts]), g2 = useMemo(() => merged(parts.conc), [parts]), g3 = useMemo(() => merged(parts.terra), [parts]);
  const { ob } = parts;
  return (
    <group position={[ob.cx, 0, ob.cz]} rotation={[0, ob.rot, 0]}>
      {g1 && <mesh geometry={g1} material={gm} castShadow receiveShadow />}
      {g2 && <mesh geometry={g2} material={concrete} castShadow receiveShadow />}
      {g3 && <mesh geometry={g3} material={terracotta} castShadow receiveShadow />}
    </group>
  );
}
