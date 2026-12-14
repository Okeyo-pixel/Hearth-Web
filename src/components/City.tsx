'use client';
import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { blockX, blockZ, clusters, landmarks, listingsFor, park, rng, roads, FLOOR_H, floorsOf } from '@/lib/data';
import { useApp } from '@/lib/store';
import { kiccGeo, mergeGeometries, towerGeo } from './geometry';
import { makeRoadTexture, makeWindowTextures } from './textures';
import { kes } from '@/lib/format';
import { TOD } from './tod';

type Lot = { x: number; z: number; w: number; d: number; h: number };

/** Procedural filler buildings between road blocks + around Upper Hill / Westlands. Deterministic. */
function buildFillers(): Lot[] {
  const r = rng(42), out: Lot[] = [];
  const hitsLandmark = (l: Lot) => landmarks.some((m) => Math.abs(l.x - m.x) < (l.w + m.w) / 2 + 8 && Math.abs(l.z - m.z) < (l.d + m.d) / 2 + 8);
  for (let i = 0; i < blockX.length - 1; i++) for (let j = 0; j < blockZ.length - 1; j++) {
    const x0 = blockX[i] + 28, x1 = blockX[i + 1] - 20, z0 = blockZ[j] + 22, z1 = blockZ[j + 1] - 22;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const core = 1 - Math.min(1, Math.hypot(cx, cz) / 420);
    const nx = Math.max(1, Math.floor((x1 - x0) / 70)), nz = Math.max(1, Math.floor((z1 - z0) / 55));
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      const w = (x1 - x0) / nx - 6, d = (z1 - z0) / nz - 6;
      const lot = { x: x0 + ((a + 0.5) * (x1 - x0)) / nx, z: z0 + ((b + 0.5) * (z1 - z0)) / nz, w, d, h: 14 + r() * (24 + core * 38) };
      if (!hitsLandmark(lot) && r() > 0.08) out.push(lot);
    }
  }
  for (const c of clusters) for (let n = 0; n < c.count; n++) {
    const ang = r() * Math.PI * 2, rad = Math.sqrt(r()) * c.r;
    const lot = { x: c.x + Math.cos(ang) * rad, z: c.z + Math.sin(ang) * rad, w: 26 + r() * 24, d: 26 + r() * 22, h: c.hMin + r() * (c.hMax - c.hMin) };
    const onRoad = roads.some((rd) => rd.pts.some((p, k) => k && distSeg(lot.x, lot.z, rd.pts[k - 1], p) < rd.w / 2 + Math.max(lot.w, lot.d) / 2));
    if (!hitsLandmark(lot) && !onRoad) out.push(lot);
  }
  return out;
}
function distSeg(px: number, pz: number, a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t));
}

export function City() {
  const tex = useMemo(() => makeWindowTextures(), []);
  const roadTex = useMemo(() => makeRoadTexture(), []);
  const mat = useRef<THREE.MeshStandardMaterial>(null!);
  const tod = useApp((s) => s.tod);
  const target = useRef(TOD[tod].windows);
  target.current = TOD[tod].windows;
  useFrame((_, dt) => { mat.current.emissiveIntensity = THREE.MathUtils.damp(mat.current.emissiveIntensity, target.current, 2, dt); });

  const fillerGeo = useMemo(() => {
    const r = rng(99);
    const geos = buildFillers().map((l) => {
      const g = towerGeo(l.w, l.h, l.d).toNonIndexed(); g.translate(l.x, 0, l.z);
      const shade = 0.78 + r() * 0.3, col = new THREE.Color().setHSL(0.58 + (r() - 0.5) * 0.08, 0.06 + r() * 0.08, 0.7 * shade);
      const n = g.attributes.position.count, c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      return g;
    });
    return mergeGeometries(geos)!;   // whole filler skyline = ONE draw call
  }, []);

  return (
    <group>
      <mesh geometry={fillerGeo} castShadow receiveShadow>
        <meshStandardMaterial ref={mat} map={tex.map} emissiveMap={tex.emissiveMap} emissive="#fff" emissiveIntensity={0} vertexColors roughness={0.55} metalness={0.15} />
      </mesh>
      {landmarks.map((l) => <Tower key={l.id} l={l} map={tex.map} emissiveMap={tex.emissiveMap} />)}
      <Ground />
      {roads.map((r) => <RoadMesh key={r.name} r={r} tex={roadTex} />)}
      <Park />
      <Ridge />
    </group>
  );
}

function Tower({ l, map, emissiveMap }: { l: (typeof landmarks)[number]; map: THREE.Texture; emissiveMap: THREE.Texture }) {
  const { select, setHovered, flyTo, hovered, selected, floor } = useApp();
  const mat = useRef<THREE.MeshStandardMaterial>(null!);
  const tod = useApp((s) => s.tod);
  const has = listingsFor(l.id);
  const geo = useMemo(() => (l.shape === 'kicc' ? kiccGeo(l.h) : towerGeo(l.w, l.h, l.d)), [l]);
  const isSel = selected === l.id, isHover = hovered === l.id;
  useFrame((_, dt) => {
    mat.current.emissiveIntensity = THREE.MathUtils.damp(mat.current.emissiveIntensity, TOD[tod].windows, 2, dt);
    mat.current.color.lerp(new THREE.Color(isSel || isHover ? '#ffffff' : l.color), 0.15);
  });
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!has.length) return;
    select(l.id, has[0].floor);
    const dist = Math.max(140, l.h * 1.5);
    flyTo({ pos: [l.x + dist * 0.7, l.h * 0.65 + 40, l.z + dist * 0.9], target: [l.x, l.h * 0.55, l.z], dur: 2.2 });
  };
  return (
    <group position={[l.x, 0, l.z]}>
      <mesh geometry={geo} castShadow receiveShadow
        onClick={onClick}
        onPointerOver={(e) => { e.stopPropagation(); if (has.length) { setHovered(l.id); document.body.style.cursor = 'pointer'; } }}
        onPointerOut={() => { setHovered(null); document.body.style.cursor = ''; }}>
        <meshStandardMaterial ref={mat} map={map} emissiveMap={emissiveMap} emissive="#fff" emissiveIntensity={0} color={l.color} roughness={0.28} metalness={0.45} />
      </mesh>
      {isSel && floor != null && (
        <mesh position={[0, Math.min(floor, floorsOf(l)) * FLOOR_H + 0.3, 0]}>
          <boxGeometry args={[l.w + 1.5, FLOOR_H * 0.9, l.d + 1.5]} />
          <meshBasicMaterial color="#ffb347" transparent opacity={0.55} depthWrite={false} />
        </mesh>
      )}
      {has.length > 0 && !isSel && (
        <Html position={[0, l.h + 14, 0]} center distanceFactor={420} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`pin ${isHover ? 'hot' : ''}`}>
            <b>{l.name}</b><span>{has.length} to let · from {kes(Math.min(...has.map((h) => h.rentPerSqm)))}/sqm</span>
          </div>
        </Html>
      )}
    </group>
  );
}

function Ground() {
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.2, 0]} receiveShadow>
        <planeGeometry args={[12000, 12000]} /><meshStandardMaterial color="#8a8f78" roughness={1} />
      </mesh>
      {/* Nairobi National Park edge, visible to the south */}
      <mesh rotation-x={-Math.PI / 2} position={[900, -0.1, 2900]}>
        <planeGeometry args={[4200, 2400]} /><meshStandardMaterial color="#6b8450" roughness={1} />
      </mesh>
    </>
  );
}

function RoadMesh({ r, tex }: { r: (typeof roads)[number]; tex: THREE.Texture }) {
  const segs = useMemo(() => r.pts.slice(1).map((p, i) => {
    const a = r.pts[i], dx = p[0] - a[0], dz = p[1] - a[1], len = Math.hypot(dx, dz);
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, r.w / 14), len / 60);
    return { cx: (a[0] + p[0]) / 2, cz: (a[1] + p[1]) / 2, len, ang: Math.atan2(dx, dz), t };
  }), [r, tex]);
  return <>{segs.map((s, i) => (
    <mesh key={i} position={[s.cx, r.major ? 0.06 : 0.04, s.cz]} rotation={[-Math.PI / 2, 0, -s.ang]} receiveShadow>
      <planeGeometry args={[r.w, s.len]} /><meshStandardMaterial map={s.t} roughness={0.9} />
    </mesh>
  ))}</>;
}

function Park() {
  const w = park.x1 - park.x0, d = park.z1 - park.z0;
  const trees = useMemo(() => {
    const rnd = rng(5), m: THREE.Matrix4[] = [];
    for (let i = 0; i < 260; i++) {
      const s = 5 + rnd() * 6;
      m.push(new THREE.Matrix4().compose(new THREE.Vector3(park.x0 + rnd() * w, s * 0.9, park.z0 + rnd() * d), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.8, s)));
    }
    return m;
  }, [w, d]);
  const ref = useRef<THREE.InstancedMesh>(null!);
  useMemo(() => { /* matrices applied in ref callback below */ }, []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[(park.x0 + park.x1) / 2, 0.02, (park.z0 + park.z1) / 2]} receiveShadow>
        <planeGeometry args={[w, d]} /><meshStandardMaterial color="#5f8a45" roughness={1} />
      </mesh>
      <instancedMesh ref={(m) => { if (m) { ref.current = m; trees.forEach((t, i) => m.setMatrixAt(i, t)); m.instanceMatrix.needsUpdate = true; } }} args={[undefined, undefined, trees.length]} castShadow>
        <icosahedronGeometry args={[0.6, 0]} /><meshStandardMaterial color="#3f6b35" roughness={1} />
      </instancedMesh>
    </group>
  );
}

/** Low-poly Ngong Hills silhouette far to the south-west. */
function Ridge() {
  const geo = useMemo(() => {
    const n = 90, pos: number[] = [], idx: number[] = [], r = rng(11);
    for (let i = 0; i <= n; i++) {
      const t = i / n, ang = THREE.MathUtils.lerp(Math.PI * 0.62, Math.PI * 0.95, t);
      const h = 260 + Math.sin(t * 22) * 90 + Math.sin(t * 7) * 150 + r() * 50, R = 5200;
      const x = Math.cos(ang) * R, z = Math.sin(ang) * R;
      pos.push(x, -20, z, x, h, z);
      if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geo}><meshStandardMaterial color="#586a5a" side={THREE.DoubleSide} roughness={1} fog /></mesh>;
}
