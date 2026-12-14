'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import green from '@/data/osm-green.json';
import { buildings, rng, roads } from '@/lib/data';
import { live } from './tod';

const WIDTH: Record<string, number> = { trunk: 26, primary: 20, secondary: 16, tertiary: 12, residential: 9, unclassified: 9 };
const MAIN = new Set(['Uhuru Highway', 'Kenyatta Avenue', 'Moi Avenue', 'Haile Selassie Avenue']);
const BIG = new Set(['trunk', 'primary', 'secondary']);

/** Flat ribbon along a polyline. */
function ribbon(pts: [number, number][], w: number, y: number, pos: number[], idx: number[]) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * w / 2, nz = (dx / l) * w / 2, k = pos.length / 3;
    pos.push(ax + nx, y, az + nz, ax - nx, y, az - nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
}
const toGeo = (pos: number[], idx: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
const lerpMat = (m: THREE.MeshStandardMaterial, day: THREE.Color, night: THREE.Color) => m.color.copy(day).lerp(night, live.night);

export function Streets() {
  const { asphalt, pave, lanes, parks } = useMemo(() => {
    const a: number[] = [], ai: number[] = [], p: number[] = [], pi: number[] = [], l: number[] = [], li: number[] = [];
    for (const r of roads) {
      const w = WIDTH[r.cls] ?? 9;
      ribbon(r.pts, w, r.cls === 'trunk' || r.cls === 'primary' ? 0.08 : 0.05, a, ai);
      if (r.cls !== 'trunk') ribbon(r.pts, w + 7, 0.03, p, pi);                                  // pavement strip under/beside the road
      if (r.name && MAIN.has(r.name) && (r.cls === 'trunk' || r.cls === 'primary')) ribbon(r.pts, 0.35, 0.1, l, li); // faint centre line
    }
    const pk = green.parks.filter((q) => q.fp.length >= 3).map((q) => { try { const sh = new THREE.Shape(q.fp.map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, 0.02, 0); return g; } catch { return null; } }).filter((g): g is THREE.ShapeGeometry => !!g);
    return { asphalt: toGeo(a, ai), pave: toGeo(p, pi), lanes: toGeo(l, li), parks: mergeGeometries(pk.map((g) => g.toNonIndexed()))! };
  }, []);
  const m = useMemo(() => ({
    asphalt: new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }),
    pave: new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), lanes: new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }),
    park: new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }),
  }), []);
  const cols = useMemo(() => ({ a: [new THREE.Color('#3A3D42'), new THREE.Color('#15171B')], p: [new THREE.Color('#B9B3A8'), new THREE.Color('#2a2c30')], l: [new THREE.Color('#E8E4D8'), new THREE.Color('#5a5850')], g: [new THREE.Color('#6F8F5A'), new THREE.Color('#1c2a1b')] }), []);
  useFrame(() => { lerpMat(m.asphalt, cols.a[0], cols.a[1]); lerpMat(m.pave, cols.p[0], cols.p[1]); lerpMat(m.lanes, cols.l[0], cols.l[1]); lerpMat(m.park, cols.g[0], cols.g[1]); });
  return (<>
    <mesh geometry={pave} material={m.pave} receiveShadow /><mesh geometry={asphalt} material={m.asphalt} receiveShadow />
    <mesh geometry={lanes} material={m.lanes} /><mesh geometry={parks} material={m.park} receiveShadow />
  </>);
}

const inPoly = (x: number, z: number, fp: [number, number][]) => { let c = false; for (let i = 0, j = fp.length - 1; i < fp.length; j = i++) { const [xi, zi] = fp[i], [xj, zj] = fp[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };

/** Instanced low-poly trees: mapped OSM trees + roadside + park scatter (skipping building footprints). */
export function Trees() {
  const pts = useMemo(() => {
    const r = rng(21), out: [number, number][] = green.trees.map((t) => [t[0], t[1]] as [number, number]);
    const cell = new Map<string, [number, number, number, number][]>(), key = (x: number, z: number) => `${Math.floor(x / 60)},${Math.floor(z / 60)}`;
    for (const b of buildings) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of b.fp) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      for (let cx = Math.floor(x0 / 60); cx <= Math.floor(x1 / 60); cx++) for (let cz = Math.floor(z0 / 60); cz <= Math.floor(z1 / 60); cz++) { const k = `${cx},${cz}`; (cell.get(k) ?? cell.set(k, []).get(k)!).push([x0 - 2, x1 + 2, z0 - 2, z1 + 2]); } }
    const blocked = (x: number, z: number) => (cell.get(key(x, z)) ?? []).some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
    for (const rd of roads) if (BIG.has(rd.cls)) { const w = (WIDTH[rd.cls] ?? 9) / 2 + 6;
      for (let i = 1; i < rd.pts.length; i++) { const [ax, az] = rd.pts[i - 1], [bx, bz] = rd.pts[i], l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / (l || 1), nz = (bx - ax) / (l || 1);
        for (let s = 0; s < l; s += 26) for (const side of [-1, 1]) { const x = ax + ((bx - ax) * s) / l + nx * w * side + (r() - 0.5) * 4, z = az + ((bz - az) * s) / l + nz * w * side + (r() - 0.5) * 4; if (!blocked(x, z) && r() < 0.8) out.push([x, z]); } } }
    for (const q of green.parks) { if (q.fp.length < 3) continue; const xs = q.fp.map((p) => p[0]), zs = q.fp.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      const want = Math.min(160, Math.round(((x1 - x0) * (z1 - z0)) / 700)); for (let n = 0, tries = 0; n < want && tries < want * 6; tries++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (inPoly(x, z, q.fp as [number, number][]) && !blocked(x, z)) { out.push([x, z]); n++; } } }
    return out.slice(0, 4500);
  }, []);
  const A = useRef<THREE.InstancedMesh>(null!), B = useRef<THREE.InstancedMesh>(null!), mat = useRef<THREE.MeshStandardMaterial>(null!);
  const day = useMemo(() => new THREE.Color('#ffffff'), []), night = useMemo(() => new THREE.Color('#2a3a2c'), []);
  useEffect(() => {
    const r = rng(8), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let a = 0, b = 0;
    for (const [x, z] of pts) { const s = 3.6 + r() * 3.2, isCone = r() < 0.3, mesh = isCone ? B.current : A.current, i = isCone ? b++ : a++;
      m.compose(new THREE.Vector3(x, s * (isCone ? 1.4 : 1.15), z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6), new THREE.Vector3(s, s * (isCone ? 1.7 : 1.1), s));
      mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.setHSL(0.27 + (r() - 0.5) * 0.06, 0.38 + r() * 0.15, 0.28 + r() * 0.12)); }
    A.current.count = a; B.current.count = b; for (const mm of [A.current, B.current]) { mm.instanceMatrix.needsUpdate = true; mm.instanceColor!.needsUpdate = true; }
  }, [pts]);
  useFrame(() => mat.current.color.copy(day).lerp(night, live.night));
  const max = pts.length;
  return (<>
    <instancedMesh ref={A} args={[undefined, undefined, max]} castShadow frustumCulled={false}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial ref={mat} roughness={1} /></instancedMesh>
    <instancedMesh ref={B} args={[undefined, undefined, max]} castShadow frustumCulled={false}><coneGeometry args={[1, 1, 6]} /><meshStandardMaterial roughness={1} color="#cfd8cc" /></instancedMesh>
  </>);
}

/** Warm streetlight dots along major roads, visible at night only. */
export function StreetLights() {
  const g = useRef<THREE.Group>(null!), ref = useRef<THREE.InstancedMesh>(null!);
  const pts = useMemo(() => { const o: [number, number][] = []; for (const rd of roads) if (BIG.has(rd.cls)) for (let i = 1; i < rd.pts.length; i++) { const [ax, az] = rd.pts[i - 1], [bx, bz] = rd.pts[i], l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / (l || 1), nz = (bx - ax) / (l || 1), w = (WIDTH[rd.cls] ?? 9) / 2 + 1;
    for (let s = 6; s < l; s += 42) o.push([ax + ((bx - ax) * s) / l + nx * w, az + ((bz - az) * s) / l + nz * w]); } return o.slice(0, 2500); }, []);
  useEffect(() => { const m = new THREE.Matrix4(); pts.forEach(([x, z], i) => { m.makeTranslation(x, 8.5, z); ref.current.setMatrixAt(i, m); }); ref.current.instanceMatrix.needsUpdate = true; }, [pts]);
  useFrame(() => { g.current.visible = live.night > 0.35; });
  return <group ref={g} visible={false}><instancedMesh ref={ref} args={[undefined, undefined, pts.length]} frustumCulled={false}><octahedronGeometry args={[1.2, 0]} /><meshBasicMaterial color="#FFC983" toneMapped={false} transparent opacity={0.75} /></instancedMesh></group>;
}

/** Low-detail distant city outside the OSM extract so the view fills to the horizon (invented filler, not real buildings). */
export function Backdrop() {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const N = 2600;
  useEffect(() => {
    const r = rng(77), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), pal = ['#C9C1B2', '#B5AD9F', '#D8D0C0', '#A7AFB2', '#BDB3A0']; let i = 0;
    while (i < N) {
      const a = r() * Math.PI * 2, d = 900 + Math.pow(r(), 0.7) * 6500, x = 100 + Math.cos(a) * d, z = 250 + Math.sin(a) * d;
      if (x > -2300 && x < 960 && z > -590 && z < 2200) continue; // inside the real OSM extract
      const w = 18 + r() * 40, dp = 18 + r() * 40, h = (6 + r() * 22) * (d < 2500 ? 1.4 : 1) + (r() < 0.03 ? 40 : 0);
      m.compose(new THREE.Vector3(x, h / 2, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.round(r() * 4) * 0.4 + 0.1), new THREE.Vector3(w, h, dp));
      ref.current.setMatrixAt(i, m); ref.current.setColorAt(i, c.set(pal[Math.floor(r() * pal.length)]).multiplyScalar(0.9 + r() * 0.15)); i++;
    }
    ref.current.instanceMatrix.needsUpdate = true; ref.current.instanceColor!.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}><boxGeometry /><meshStandardMaterial roughness={0.9} /></instancedMesh>;
}
