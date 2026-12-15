'use client';
import { useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildings, heroIds, heroes, listingsFor, rng, roads, FLOOR_H, floorsOf } from '@/lib/data';
import type { Hero, Pt } from '@/lib/types';
import { useApp } from '@/lib/store';
import { kes } from '@/lib/format';
import { focusBuilding } from '@/lib/focus';
import { makeMassingMaterial, PALETTE, prepMassing } from './massing';
import { live } from './tod';
import { GLB_SLUG, GlbTower } from './GlbTower';
import { Backdrop, Streets, StreetLights, Trees } from './Streets';
const LandmarkModel = lazy(() => import('./landmarks').then((m) => ({ default: m.LandmarkModel })));
const hasLandmark = (id: string) => ['kicc', 'times-tower', 'britam-tower', 'uap-tower', 'teleposta-towers'].includes(id);

/** Extrude an OSM footprint upward. Side-wall UVs are world metres, so the window tile repeat is set once on the texture. */
function extrude(fp: Pt[], h: number) {
  const shape = new THREE.Shape(fp.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}
const hash = (n: number) => ((Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0) / 4294967296);

/** Buildings at least this tall (OSM height, m) are still drawn over the Google imagery. */
const TOWER_MIN_H = 28;

export function City() {
  const photoreal = useApp((s) => s.tiles.on);
  const { mat, uNight } = useMemo(() => makeMassingMaterial(), []);
  useFrame(() => { uNight.value = live.night; });

  // All non-hero OSM buildings merged into one mesh = one draw call. Plain concrete massing; windows are procedural (night only).
  const skyline = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [], tall: THREE.BufferGeometry[] = [];
    for (const b of buildings) {
      if (heroIds.has(b.id) || b.fp.length < 3) continue;
      const first = geos.length, h = b.h ?? 9 + hash(b.id) * 24, base = PALETTE[Math.floor(hash(b.id + 1) * PALETTE.length)];
      try {
        geos.push(prepMassing(extrude(b.fp, h).toNonIndexed(), hash(b.id + 3), h, base));
        if (h > 10 && b.fp.length >= 4) { // roof clutter: plant room, stair core, water tank (varied per building)
          const cx = b.fp.reduce((a, p) => a + p[0], 0) / b.fp.length, cz = b.fp.reduce((a, p) => a + p[1], 0) / b.fp.length, r1 = hash(b.id + 4), r2 = hash(b.id + 5), r3 = hash(b.id + 6);
          const roof = base.clone().multiplyScalar(0.78);
          if (r1 < 0.7) { const bx = new THREE.BoxGeometry(3.5 + r2 * 5, 2.6 + r3 * 2.4, 3 + r1 * 5).toNonIndexed(); bx.translate(cx + (r2 - 0.5) * 4, h + 1.6, cz + (r3 - 0.5) * 4); geos.push(prepMassing(bx, hash(b.id + 3), 0, roof)); }
          if (r2 < 0.4) { const t = new THREE.CylinderGeometry(1.5, 1.5, 2.6, 8).toNonIndexed(); t.translate(cx + 5 * (r3 - 0.5), h + 1.3, cz - 4 * (r1 - 0.5)); geos.push(prepMassing(t, hash(b.id + 3), 0, new THREE.Color('#8A8F93'))); }
          if (h > 45) { const m = new THREE.CylinderGeometry(0.25, 0.4, 7 + r1 * 8, 5).toNonIndexed(); m.translate(cx, h + 3.5 + r1 * 4, cz); geos.push(prepMassing(m, hash(b.id + 3), 0, new THREE.Color('#9A9EA0'))); }
        }
        if (b.h != null && b.h >= TOWER_MIN_H) tall.push(...geos.slice(first)); // real OSM height: kept for Google 3D mode
      } catch { /* degenerate footprint, skip */ }
    }
    return { all: mergeGeometries(geos)!, towers: tall.length ? mergeGeometries(tall) : null };
  }, []);

  return (
    <group>
      <mesh geometry={skyline.all} material={mat} castShadow receiveShadow visible={!photoreal} />
      {/* Google 3D: its Nairobi tiles are imagery on terrain with no building geometry, so the real-height OSM towers stand on the photo instead */}
      {photoreal && skyline.towers && <mesh geometry={skyline.towers} material={mat} />}
      {heroes.map((h) => <HeroTower key={h.id} hero={h} />)}
      {!photoreal && <Streets />}
      {!photoreal && <Backdrop />}
      {!photoreal && <Trees />}
      {!photoreal && <StreetLights />}
      {!photoreal && <Traffic />}
      {!photoreal && <Ground />}
      {!photoreal && <Ridge />}
    </group>
  );
}

function HeroTower({ hero: l }: { hero: Hero }) {
  const photoreal = useApp((s) => s.tiles.on), { setHovered, hovered, selected, floor } = useApp(), cl = useApp((s) => s.clusters[l.id]);
  const { mat, uNight } = useMemo(() => makeMassingMaterial(), []);
  const geo = useMemo(() => prepMassing(extrude(l.fp, l.h).toNonIndexed(), hash(l.osmId), l.h, PALETTE[2]), [l]);
  const isSel = selected === l.id, isHover = hovered === l.id;
  const has = listingsFor(l.id);
  const target = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    uNight.value = live.night;
    mat.emissive.lerp(target.set(isSel || isHover ? '#ff8a3c' : '#000000'), 0.15); mat.emissiveIntensity = isSel ? 0.07 : 0.1;
  });
  const onClick = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); focusBuilding(l.id); };
  const hover = { onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHovered(l.id); document.body.style.cursor = 'pointer'; }, onPointerOut: () => { setHovered(null); document.body.style.cursor = ''; } };
  const slabW = useMemo(() => { const xs = l.fp.map((p) => p[0]), zs = l.fp.map((p) => p[1]); return [Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs), (Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...zs) + Math.min(...zs)) / 2]; }, [l]);
  return (
    <group position={[l.x, 0, l.z]}>
      {(() => {
        const plain = <mesh geometry={geo} material={mat} castShadow receiveShadow onClick={onClick} {...hover} />;
        const proc = hasLandmark(l.id)
          ? <Suspense fallback={<mesh geometry={geo} material={mat} castShadow onClick={onClick} {...hover} />}><group onClick={onClick} {...hover}><LandmarkModel hero={l} /></group></Suspense>
          : plain;
        // Studio 3D: a hand-made .glb replaces the procedural tower once its file exists; otherwise the procedural one stays.
        return GLB_SLUG[l.id]
          ? <GlbTower heroId={l.id} fallback={proc} />
          : proc;
      })()}
      {/* Oversized invisible hit volume: easy to click from the overview */}
      <mesh position={[slabW[2], (l.h + 30) / 2, slabW[3]]} onClick={onClick} {...hover}>
        <boxGeometry args={[slabW[0] + 24, l.h + 30, slabW[1] + 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {isSel && floor != null && (
        <mesh position={[slabW[2], Math.min(floor, floorsOf(l)) * FLOOR_H - FLOOR_H / 2, slabW[3]]}>
          <boxGeometry args={[slabW[0] + 1.2, FLOOR_H * 0.16, slabW[1] + 1.2]} />
          <meshBasicMaterial color="#F05A3C" transparent opacity={0.22} depthWrite={false} />
        </mesh>
      )}
      {!isSel && (!cl || cl.lead) && (
        <Html position={[0, l.h + 16, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'auto' }}>
          <button className={`hs ${isHover ? 'hot' : ''} ${cl && cl.count > 1 ? 'multi' : ''}`} aria-label={cl && cl.count > 1 ? `${cl.count} buildings` : l.name}
            onClick={() => (cl && cl.count > 1 ? (window as unknown as { hearthZoomTo?: (x: number, z: number) => void }).hearthZoomTo?.(l.x, l.z) : focusBuilding(l.id))}
            onPointerEnter={() => setHovered(l.id)} onPointerLeave={() => setHovered(null)}>
            {cl && cl.count > 1 ? <b>{cl.count}</b> : <i />}
            <span className="hs-name">{cl && cl.count > 1 ? `${cl.count} buildings · zoom in` : l.name}<small>{!(cl && cl.count > 1) && (has.length ? `${has.length} to let · from ${kes(Math.min(...has.map((h) => h.rentPerSqm)))}/sqm` : 'Profile only')}</small></span>
          </button>
        </Html>
      )}
    </group>
  );
}

/** Instanced cars following real OSM road polylines. */
const N_CARS = 160;
function Traffic() {
  const ref = useRef<THREE.InstancedMesh>(null!), carMat = useRef<THREE.MeshStandardMaterial>(null!);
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
    carMat.current.emissiveIntensity = live.night * 0.9;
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
      <boxGeometry /><meshStandardMaterial ref={carMat} emissive="#ffe9b0" emissiveIntensity={0} roughness={0.5} metalness={0.2} />
    </instancedMesh>
  );
}

function Ground() {
  const m = useRef<THREE.MeshStandardMaterial>(null!), dayC = useMemo(() => new THREE.Color('#7B6F57'), []), nightC = useMemo(() => new THREE.Color('#15180f'), []);
  useFrame(() => m.current.color.copy(dayC).lerp(nightC, live.night));
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[100, -0.2, 150]} receiveShadow><planeGeometry args={[40000, 40000]} /><meshStandardMaterial ref={m} color="#7B6F57" roughness={1} /></mesh>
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
