'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildings, heroIds, heroes, listingsFor, rng, roads, FLOOR_H, floorsOf } from '@/lib/data';
import type { Hero, Pt } from '@/lib/types';
import { useApp } from '@/lib/store';
import { kes } from '@/lib/format';
import { focusBuilding } from '@/lib/focus';
import { makeWindowTextures } from './textures';
import { TOD } from './tod';

/** Extrude an OSM footprint upward. Side-wall UVs are world metres, so the window tile repeat is set once on the texture. */
function extrude(fp: Pt[], h: number) {
  const shape = new THREE.Shape(fp.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}
const hash = (n: number) => ((Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0) / 4294967296);

export function City() {
  const tex = useMemo(() => {
    const t = makeWindowTextures();
    for (const x of [t.map, t.emissiveMap]) x.repeat.set(1 / 14.4, 1 / 15.2);
    return t;
  }, []);
  const winMat = useRef<THREE.MeshStandardMaterial>(null!);
  const tod = useApp((s) => s.tod);
  useFrame((_, dt) => { winMat.current.emissiveIntensity = THREE.MathUtils.damp(winMat.current.emissiveIntensity, TOD[tod].windows, 2, dt); });

  // All non-hero OSM buildings merged into one mesh = one draw call.
  const skyline = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    for (const b of buildings) {
      if (heroIds.has(b.id) || b.fp.length < 3) continue;
      const h = b.h ?? 9 + hash(b.id) * 24;
      try {
        const g = extrude(b.fp, h).toNonIndexed();
        const c = new THREE.Color().setHSL(0.58, 0.05 + hash(b.id + 1) * 0.07, 0.55 + hash(b.id + 2) * 0.25);
        const n = g.attributes.position.count, col = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        g.deleteAttribute('uv1' as never);
        geos.push(g);
      } catch { /* degenerate footprint, skip */ }
    }
    return mergeGeometries(geos)!;
  }, []);

  return (
    <group>
      <mesh geometry={skyline} castShadow receiveShadow>
        <meshStandardMaterial ref={winMat} map={tex.map} emissiveMap={tex.emissiveMap} emissive="#fff" emissiveIntensity={0} vertexColors roughness={0.6} metalness={0.1} side={THREE.DoubleSide} />
      </mesh>
      {heroes.map((h) => <HeroTower key={h.id} hero={h} map={tex.map} emissiveMap={tex.emissiveMap} />)}
      <Roads />
      <Traffic />
      <Ground />
      <Ridge />
    </group>
  );
}

function HeroTower({ hero: l, map, emissiveMap }: { hero: Hero; map: THREE.Texture; emissiveMap: THREE.Texture }) {
  const { setHovered, hovered, selected, floor, tod } = useApp();
  const mat = useRef<THREE.MeshStandardMaterial>(null!);
  const geo = useMemo(() => extrude(l.fp, l.h), [l]);
  const isSel = selected === l.id, isHover = hovered === l.id;
  const has = listingsFor(l.id);
  const target = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    mat.current.emissiveIntensity = THREE.MathUtils.damp(mat.current.emissiveIntensity, TOD[tod].windows, 2, dt);
    mat.current.color.lerp(target.set(isSel || isHover ? '#ffe2b8' : '#d7e3ee'), 0.15);
  });
  const onClick = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); focusBuilding(l.id); };
  const hover = { onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHovered(l.id); document.body.style.cursor = 'pointer'; }, onPointerOut: () => { setHovered(null); document.body.style.cursor = ''; } };
  const slabW = useMemo(() => { const xs = l.fp.map((p) => p[0]), zs = l.fp.map((p) => p[1]); return [Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs), (Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...zs) + Math.min(...zs)) / 2]; }, [l]);
  return (
    <group position={[l.x, 0, l.z]}>
      <mesh geometry={geo} castShadow receiveShadow onClick={onClick} {...hover}>
        <meshStandardMaterial ref={mat} map={map} emissiveMap={emissiveMap} emissive="#fff" emissiveIntensity={0} roughness={0.4} metalness={0.05} side={THREE.DoubleSide} />
      </mesh>
      {/* Oversized invisible hit volume: easy to click from the overview */}
      <mesh position={[slabW[2], (l.h + 30) / 2, slabW[3]]} onClick={onClick} {...hover}>
        <boxGeometry args={[slabW[0] + 24, l.h + 30, slabW[1] + 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {isSel && floor != null && (
        <mesh position={[slabW[2], Math.min(floor, floorsOf(l)) * FLOOR_H - FLOOR_H / 2, slabW[3]]}>
          <boxGeometry args={[slabW[0] + 1.5, FLOOR_H * 0.92, slabW[1] + 1.5]} />
          <meshBasicMaterial color="#ffb347" transparent opacity={0.6} depthWrite={false} />
        </mesh>
      )}
      {!isSel && (
        <Html position={[0, l.h + 16, 0]} center distanceFactor={500} zIndexRange={[10, 0]} style={{ pointerEvents: 'auto' }}>
          <div className={`pin ${isHover ? 'hot' : ''}`} onClick={() => focusBuilding(l.id)} onPointerEnter={() => setHovered(l.id)} onPointerLeave={() => setHovered(null)}>
            <b>{l.name}</b><span>{has.length ? <>{has.length} to let · from {kes(Math.min(...has.map((h) => h.rentPerSqm)))}/sqm <i>sample</i></> : 'Profile only'}</span>
          </div>
        </Html>
      )}
    </group>
  );
}

const WIDTH: Record<string, number> = { trunk: 26, primary: 20, secondary: 16, tertiary: 12, residential: 9, unclassified: 9 };
function Roads() {
  const geo = useMemo(() => {
    const pos: number[] = [], idx: number[] = [];
    for (const r of roads) {
      const w = (WIDTH[r.cls] ?? 9) / 2, y = r.cls === 'trunk' || r.cls === 'primary' ? 0.08 : 0.05;
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
        const nx = (-dz / l) * w, nz = (dx / l) * w, k = pos.length / 3;
        pos.push(ax + nx, y, az + nz, ax - nx, y, az - nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz);
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial color="#2c2e33" roughness={0.95} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-1} /></mesh>;
}

/** Instanced cars following real OSM road polylines. */
const N_CARS = 160;
function Traffic() {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const tod = useApp((s) => s.tod);
  const cars = useMemo(() => {
    const r = rng(3), main = roads.filter((x) => ['trunk', 'primary', 'secondary'].includes(x.cls) && x.pts.length > 1);
    return Array.from({ length: N_CARS }, () => {
      const road = main[Math.floor(r() * main.length)], pts = road.pts;
      const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = lens.reduce((a, b) => a + b, 0);
      return { pts, lens, total, s: r() * total, v: 7 + r() * 8, dir: road.oneway || r() < 0.5 ? 1 : -1, lane: road.oneway ? 0 : 3.2, color: new THREE.Color().setHSL(r(), 0.3, 0.4 + r() * 0.4) };
    });
  }, []);
  useEffect(() => { cars.forEach((c, i) => ref.current.setColorAt(i, c.color)); ref.current.instanceColor!.needsUpdate = true; }, [cars]);
  const m = useMemo(() => new THREE.Matrix4(), []), q = useMemo(() => new THREE.Quaternion(), []), up = new THREE.Vector3(0, 1, 0);
  useFrame((_, dt) => {
    cars.forEach((c, i) => {
      c.s = (c.s + c.dir * c.v * Math.min(dt, 0.1) + c.total) % c.total;
      let s = c.s, k = 0; while (k < c.lens.length - 1 && s > c.lens[k]) s -= c.lens[k++];
      const a = c.pts[k], b = c.pts[k + 1], t = s / (c.lens[k] || 1), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      const ox = (-dz / l) * c.lane * c.dir, oz = (dx / l) * c.lane * c.dir;
      q.setFromAxisAngle(up, Math.atan2(dx * c.dir, dz * c.dir));
      m.compose(new THREE.Vector3(a[0] + dx * t + ox, 0.9, a[1] + dz * t + oz), q, new THREE.Vector3(1.9, 1.5, 4.4));
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N_CARS]} frustumCulled={false} castShadow>
      <boxGeometry /><meshStandardMaterial emissive="#ffe9b0" emissiveIntensity={TOD[tod].lights * 0.9} roughness={0.4} metalness={0.6} />
    </instancedMesh>
  );
}

function Ground() {
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[100, -0.2, 150]} receiveShadow><planeGeometry args={[14000, 14000]} /><meshStandardMaterial color="#8a8f78" roughness={1} /></mesh>
      {/* Nairobi National Park edge to the south */}
      <mesh rotation-x={-Math.PI / 2} position={[600, -0.1, 3600]}><planeGeometry args={[5000, 2600]} /><meshStandardMaterial color="#6b8450" roughness={1} /></mesh>
    </>
  );
}

/** Low-poly Ngong Hills silhouette to the south-west. */
function Ridge() {
  const geo = useMemo(() => {
    const n = 90, pos: number[] = [], idx: number[] = [], r = rng(11);
    for (let i = 0; i <= n; i++) {
      const t = i / n, ang = THREE.MathUtils.lerp(Math.PI * 0.55, Math.PI * 0.9, t);
      const h = 280 + Math.sin(t * 22) * 90 + Math.sin(t * 7) * 160 + r() * 50, R = 7000;
      const x = 100 + Math.cos(ang) * R, z = 150 + Math.sin(ang) * R;
      pos.push(x, -20, z, x, h, z);
      if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geo}><meshStandardMaterial color="#586a5a" side={THREE.DoubleSide} roughness={1} /></mesh>;
}
