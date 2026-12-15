'use client';
import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { AdaptiveDpr, CameraControls, PerformanceMonitor, Stars } from '@react-three/drei';
import type CameraControlsImpl from 'camera-controls';
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { City } from './City';
import { Tiles3D } from './Tiles3D';
import { Guard } from './Fallback';
import { live, paramsAt } from './tod';
import { useApp } from '@/lib/store';
import { heroes } from '@/lib/data';

/** Landing shot: low, near eye level from Upper Hill (Rahimtulla area) looking north-east at the CBD skyline. */
const HOME = { pos: [-560, 300, 1480] as [number, number, number], target: [140, 50, 200] as [number, number, number] };
export const FOV = 38;
const ENV_INTENSITY = { day: 0.6, dusk: 0.5, night: 0.35 };

/** The dome is re-centred on the camera every frame and sits inside the camera far plane (16000), so zooming out can never leave it and expose the black clear colour. */
const SKY_R = 12000;

/** Gradient sky dome (horizon -> zenith) with a soft sun glow. Colours come from the time-of-day keyframes. */
function Sky({ dome, mesh }: { dome: React.RefObject<THREE.ShaderMaterial | null>; mesh: React.RefObject<THREE.Mesh | null> }) {
  return (
    <mesh ref={mesh as never} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[SKY_R, 32, 16]} />
      <shaderMaterial ref={dome as never} side={THREE.BackSide} depthWrite={false} toneMapped={false}
        uniforms={{ hor: { value: new THREE.Color() }, zen: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: new THREE.Color() } }}
        vertexShader="varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }"
        fragmentShader={'uniform vec3 hor; uniform vec3 zen; uniform vec3 sunDir; uniform vec3 glow; varying vec3 vDir;\nvoid main(){\n float t = pow(clamp(vDir.y, 0.0, 1.0), 0.55);\n vec3 c = mix(hor, zen, t);\n float s = max(dot(normalize(vDir), sunDir), 0.0);\n c += glow * (pow(s, 24.0) * 0.45 + pow(s, 400.0) * 0.8);\n gl_FragColor = vec4(c, 1.0);\n #include <colorspace_fragment>\n}'} />
    </mesh>
  );
}

function Lights({ onNight, onReady }: { onNight: (b: boolean) => void; onReady: () => void }) {
  const sun = useRef<THREE.DirectionalLight>(null!), moon = useRef<THREE.DirectionalLight>(null!), amb = useRef<THREE.AmbientLight>(null!);
  const dome = useRef<THREE.ShaderMaterial>(null), skyMesh = useRef<THREE.Mesh>(null), stars = useRef<THREE.Group>(null!);
  const { scene, gl } = useThree();
  const cur = useRef(useApp.getState().hour), envs = useRef<Partial<Record<'day' | 'dusk' | 'night', THREE.Texture>>>({});
  const envKey = useRef<'day' | 'dusk' | 'night'>('day'), envFade = useRef(1), wasNight = useRef(false);
  const v = useRef({ dir: new THREE.Vector3(), tmp: new THREE.Vector3(), tgt: new THREE.Vector3() }).current;

  useEffect(() => {
    (window as unknown as { __hearthGL: THREE.WebGLRenderer }).__hearthGL = gl; scene.fog = new THREE.FogExp2('#c6d8e8', 0.00016); gl.toneMapping = THREE.NoToneMapping; // tone mapping is done by the ToneMapping effect
    const pm = new THREE.PMREMGenerator(gl), ld = new RGBELoader(); let dead = false;
    const order = (['dusk', 'day', 'night'] as const), first = paramsAt(useApp.getState().hour).env, seq = [first, ...order.filter((k) => k !== first)];
    const next = (i: number) => { if (dead || i >= seq.length) return; const k = seq[i]; ld.load(`/hdri/${k}.hdr`, (t) => { if (dead) return; envs.current[k] = pm.fromEquirectangular(t).texture; t.dispose(); if (i === 0) { scene.environment = envs.current[k]!; envKey.current = k; } onReady(); next(i + 1); }, undefined, () => next(i + 1)); };
    next(0);
    return () => { dead = true; pm.dispose(); };
  }, [scene, gl]);

  useFrame((state, dt) => {
    const target = useApp.getState().hour; cur.current += (target - cur.current) * (1 - Math.exp(-2.5 * dt));
    const p = paramsAt(cur.current); live.night = p.night; live.hour = cur.current;
    const exp = p.exp, cc = state.controls as unknown as CameraControlsImpl | null, tgt = cc ? cc.getTarget(v.tgt) : v.tgt.set(100, 0, 250);
    // sun (shadow caster), shadow camera fitted around the camera target only
    const a = THREE.MathUtils.degToRad(p.az), e = THREE.MathUtils.degToRad(p.el);
    v.dir.set(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
    sun.current.position.copy(tgt).addScaledVector(v.dir, 1500); sun.current.target.position.copy(tgt); sun.current.target.updateMatrixWorld();
    sun.current.color.copy(p.sun); sun.current.intensity = p.sunI * exp;
    const dist = state.camera.position.distanceTo(tgt), s = Math.min(900, Math.max(160, dist * 0.9)), sc = sun.current.shadow.camera;
    if (Math.abs(sc.right - s) > 8) { sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s; sc.updateProjectionMatrix(); }
    sun.current.castShadow = p.el > 3;
    moon.current.position.set(tgt.x - 600, 1200, tgt.z + 500); moon.current.target.position.copy(tgt); moon.current.target.updateMatrixWorld(); moon.current.intensity = p.moonI * exp * 2.2;
    amb.current.color.copy(p.ambC); amb.current.intensity = p.amb * exp;
    // sky + fog
    if (dome.current) { const u = dome.current.uniforms; u.hor.value.copy(p.hor); u.zen.value.copy(p.zen); u.sunDir.value.copy(v.dir); u.glow.value.copy(p.sun).multiplyScalar(Math.max(0, p.sunI / 3)); }
    { const f = scene.fog as THREE.FogExp2, ph = useApp.getState().tiles.on; f.color.copy(p.hor); state.gl.setClearColor(p.hor, 1); skyMesh.current?.position.copy(state.camera.position); f.density = ph ? 0.00005 : 0.00016; } scene.background = null; // real imagery: only a faint haze, so detail shows through
    stars.current.visible = p.night > 0.6; stars.current.position.copy(state.camera.position);
    // environment: fade out, swap, fade in
    if (p.env !== envKey.current && envs.current[p.env]) { envFade.current = Math.max(0, envFade.current - dt * 3); if (envFade.current <= 0.02) { envKey.current = p.env; scene.environment = envs.current[p.env]!; } }
    else envFade.current = Math.min(1, envFade.current + dt * 3);
    scene.environmentIntensity = ENV_INTENSITY[envKey.current] * envFade.current * exp;
    const nightNow = p.night > 0.5; if (nightNow !== wasNight.current) { wasNight.current = nightNow; onNight(nightNow); }
  });
  return (<>
    <ambientLight ref={amb} />
    <directionalLight ref={sun} castShadow shadow-mapSize={[1536, 1536]} shadow-bias={-0.0004} shadow-camera-far={4000} />
    <directionalLight ref={moon} color="#8CA0D0" />
    <Sky dome={dome} mesh={skyMesh} />
    <group ref={stars}><Stars radius={3000} depth={200} count={3000} factor={9} fade /></group>
  </>);
}

/** Merges hotspots that land close together on screen into one dot with a count (updated ~4x/s). */
function Clusterer() {
  const { camera, size } = useThree(); const t = useRef(0), v = useRef(new THREE.Vector3()).current;
  useEffect(() => {
    (window as unknown as { hearthZoomTo: (x: number, z: number) => void }).hearthZoomTo = (x, z) => {
      const p = camera.position, tx = x, tz = z; useApp.getState().flyTo({ pos: [p.x + (tx - p.x) * 0.55, Math.max(60, p.y * 0.55), p.z + (tz - p.z) * 0.55], target: [tx, 40, tz], dur: 1.1 });
    };
  }, [camera]);
  useFrame((_, dt) => {
    t.current += dt; if (t.current < 0.25) return; t.current = 0;
    const pts = heroes.map((h) => { v.set(h.x, h.h + 16, h.z).project(camera); return { id: h.id, x: (v.x * 0.5 + 0.5) * size.width, y: (-v.y * 0.5 + 0.5) * size.height, ok: v.z < 1 }; }).filter((p) => p.ok);
    const out: Record<string, { lead: boolean; count: number }> = {}, used = new Set<string>();
    for (const p of pts) { if (used.has(p.id)) continue; const grp = pts.filter((q) => !used.has(q.id) && Math.hypot(q.x - p.x, q.y - p.y) < 44); grp.forEach((q) => used.add(q.id)); grp.forEach((q, i) => { out[q.id] = { lead: i === 0, count: grp.length }; }); }
    const prev = useApp.getState().clusters, keys = Object.keys(out);
    if (keys.length !== Object.keys(prev).length || keys.some((k) => !prev[k] || prev[k].lead !== out[k].lead || prev[k].count !== out[k].count)) useApp.getState().setClusters(out);
  });
  return null;
}

function Post({ night }: { night: boolean }) {
  const q = useApp((s) => s.quality);
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {q === 'high' ? <N8AO aoRadius={6} intensity={2.2} quality="low" /> : <></>}
      {night ? <Bloom luminanceThreshold={0.9} intensity={0.55} mipmapBlur /> : <></>}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  );
}

/** Eased fly-to (1.2 s default) driven by the store; very slow idle drift on the landing shot until the first interaction. */
/** Tiles mode: scene origin is already at Nairobi ground (ORIGIN_HEIGHT in Tiles3D), so local ground is y ~ 0 and the orbit pivot is kept in this band. */
const TILES_PIVOT_MAX_Y = 150;
function CameraRig({ controls, tiles }: { controls: React.RefObject<CameraControlsImpl | null>; tiles: boolean }) {
  const { camera, gl } = useThree(); const tv = useRef(new THREE.Vector3()).current;
  const req = useApp((s) => s.cam);
  const idle = useRef({ active: true, t: 0 });
  const anim = useRef<{ t: number; dur: number; p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3 } | null>(null);
  useEffect(() => {
    const c = controls.current; if (!c) return;
    c.setLookAt(...HOME.pos, ...HOME.target, false);
    (window as unknown as { __hearthCam: unknown }).__hearthCam = { camera, controls: c };
    const stop = () => { idle.current.active = false; anim.current = null; }; // any user input hands control back to the controls
    const el = gl.domElement; for (const e of ['pointerdown', 'wheel', 'touchstart', 'keydown']) el.addEventListener(e, stop, { passive: true });
    return () => { for (const e of ['pointerdown', 'wheel', 'touchstart', 'keydown']) el.removeEventListener(e, stop); };
  }, [controls, gl, camera]);
  useEffect(() => {
    const c = controls.current; if (!req || !c) return;
    idle.current.active = false;
    anim.current = { t: 0, dur: req.dur ?? 1.2, p0: camera.position.clone(), p1: new THREE.Vector3(...req.pos), t0: c.getTarget(new THREE.Vector3()), t1: new THREE.Vector3(...req.target) };
  }, [req, camera, controls]);
  useFrame((_, dt) => {
    const c = controls.current; if (!c) return;
    const a = anim.current;
    if (a) {
      a.t = Math.min(1, a.t + dt / a.dur);
      const e = a.t < 0.5 ? 4 * a.t ** 3 : 1 - (-2 * a.t + 2) ** 3 / 2; // ease-in-out
      const p = a.p0.clone().lerp(a.p1, e), t = a.t0.clone().lerp(a.t1, e);
      c.setLookAt(p.x, Math.max(3, p.y), p.z, t.x, t.y, t.z, false); if (a.t >= 1) anim.current = null;
    } else if (idle.current.active && (idle.current.t += dt) < 60) c.rotate(dt * 0.006, 0, false);
    if (camera.position.y < 2) c.setPosition(camera.position.x, 2, camera.position.z, false); // never below ground
    if (tiles && !anim.current) { // zoom-to-cursor aimed at sky/horizon drags the pivot into mid-air and zoom then stalls at minDistance: keep it near the ground
      const t = c.getTarget(tv); if (t.y > TILES_PIVOT_MAX_Y || t.y < 0) c.setTarget(t.x, THREE.MathUtils.clamp(t.y, 0, TILES_PIVOT_MAX_Y), t.z, false);
    }
  });
  return null;
}

export function Scene() {
  const controls = useRef<CameraControlsImpl | null>(null);
  const flyTo = useApp((s) => s.flyTo);
  const [night, setNight] = useState(false), [ready, setReady] = useState(false);
  const [dpr, setDpr] = useState(1.5), tiles = useApp((s) => s.tiles);
  useEffect(() => {
    const w = window as unknown as { hearthHome: () => void; hearthZoom: (d: number) => void };
    w.hearthHome = () => flyTo({ ...HOME, dur: 1.8 });
    w.hearthZoom = (d) => { void controls.current?.dolly(d, true); };
  }, [flyTo]);
  return (
    <><div className="cv"><Canvas shadows="soft" dpr={dpr} camera={{ fov: FOV, near: 2, far: 16000 }} gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: 'default' }} onPointerMissed={() => useApp.getState().select(null)}>
      <PerformanceMonitor onDecline={() => { setDpr(1); useApp.getState().setQuality('low'); }} onIncline={() => setDpr(1.5)} flipflops={3} onFallback={() => setDpr(1)} />
      <AdaptiveDpr pixelated={false} />
      <Lights onNight={setNight} onReady={() => setReady(true)} />
      <City />
      {/* Google 3D is isolated: if it throws or loses its context it switches itself off (Studio 3D keeps rendering) instead of killing the canvas */}
      {tiles.on && tiles.token && <Guard key={tiles.token} fallback={() => null} onError={(m) => useApp.getState().setTiles({ on: false, error: m })}><Tiles3D token={tiles.token} assetId={tiles.assetId ?? '2275207'} /></Guard>}
      <CameraControls ref={controls as never} makeDefault minDistance={40} maxDistance={tiles.on ? 8000 : 2600} minPolarAngle={0.35} maxPolarAngle={Math.PI / 2 - 0.03} smoothTime={0.25} draggingSmoothTime={0.12} dollyToCursor />
      <CameraRig controls={controls} tiles={tiles.on} />
      <Clusterer />
      <Post night={night} />
    </Canvas></div>
    <div className={`veil ${ready ? 'gone' : ''}`}><b>HEARTH</b><span>Loading Nairobi…</span></div></>
  );
}
