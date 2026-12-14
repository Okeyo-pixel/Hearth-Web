'use client';
import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { City } from './City';
import { live, paramsAt } from './tod';
import { useApp } from '@/lib/store';
import type { OrbitControls as OC } from 'three-stdlib';

const HOME = { pos: [900, 520, -380] as [number, number, number], target: [40, 20, 330] as [number, number, number] };
const ENV_INTENSITY = { day: 0.6, dusk: 0.5, night: 0.35 };

/** Gradient sky dome (horizon -> zenith) with a soft sun glow. Colours come from the time-of-day keyframes. */
function Sky({ dome }: { dome: React.RefObject<THREE.ShaderMaterial | null> }) {
  return (
    <mesh renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[9000, 32, 16]} />
      <shaderMaterial ref={dome as never} side={THREE.BackSide} depthWrite={false} toneMapped={false}
        uniforms={{ hor: { value: new THREE.Color() }, zen: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: new THREE.Color() } }}
        vertexShader="varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }"
        fragmentShader={'uniform vec3 hor; uniform vec3 zen; uniform vec3 sunDir; uniform vec3 glow; varying vec3 vDir;\nvoid main(){\n float t = pow(clamp(vDir.y, 0.0, 1.0), 0.55);\n vec3 c = mix(hor, zen, t);\n float s = max(dot(normalize(vDir), sunDir), 0.0);\n c += glow * (pow(s, 24.0) * 0.45 + pow(s, 400.0) * 0.8);\n gl_FragColor = vec4(c, 1.0);\n #include <colorspace_fragment>\n}'} />
    </mesh>
  );
}

function Lights({ onNight }: { onNight: (b: boolean) => void }) {
  const sun = useRef<THREE.DirectionalLight>(null!), moon = useRef<THREE.DirectionalLight>(null!), amb = useRef<THREE.AmbientLight>(null!);
  const dome = useRef<THREE.ShaderMaterial>(null), stars = useRef<THREE.Group>(null!);
  const { scene, gl } = useThree();
  const cur = useRef(useApp.getState().hour), envs = useRef<Partial<Record<'day' | 'dusk' | 'night', THREE.Texture>>>({});
  const envKey = useRef<'day' | 'dusk' | 'night'>('day'), envFade = useRef(1), wasNight = useRef(false);
  const v = useRef({ dir: new THREE.Vector3(), tmp: new THREE.Vector3() }).current;

  useEffect(() => {
    scene.fog = new THREE.FogExp2('#c6d8e8', 0.00035); gl.toneMapping = THREE.NoToneMapping; // tone mapping is done by the ToneMapping effect
    const pm = new THREE.PMREMGenerator(gl), ld = new RGBELoader(); let dead = false;
    (['day', 'dusk', 'night'] as const).forEach((k) => ld.load(`/hdri/${k}.hdr`, (t) => { if (dead) return; envs.current[k] = pm.fromEquirectangular(t).texture; t.dispose(); if (k === 'day') scene.environment = envs.current.day!; }));
    return () => { dead = true; pm.dispose(); };
  }, [scene, gl]);

  useFrame((state, dt) => {
    const target = useApp.getState().hour; cur.current += (target - cur.current) * (1 - Math.exp(-2.5 * dt));
    const p = paramsAt(cur.current); live.night = p.night; live.hour = cur.current;
    const exp = p.exp, tgt = ((state.controls as OC | null)?.target) ?? v.tmp.set(100, 0, 250);
    // sun (shadow caster), shadow camera fitted around the camera target only
    const a = THREE.MathUtils.degToRad(p.az), e = THREE.MathUtils.degToRad(p.el);
    v.dir.set(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
    sun.current.position.copy(tgt).addScaledVector(v.dir, 1500); sun.current.target.position.copy(tgt); sun.current.target.updateMatrixWorld();
    sun.current.color.copy(p.sun); sun.current.intensity = p.sunI * exp;
    const dist = state.camera.position.distanceTo(tgt), s = Math.min(900, Math.max(160, dist * 0.9)), sc = sun.current.shadow.camera;
    if (Math.abs(sc.right - s) > 8) { sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s; sc.updateProjectionMatrix(); }
    sun.current.castShadow = p.el > 3;
    moon.current.position.copy(tgt).set(tgt.x - 600, 1200, tgt.z + 500); moon.current.target.position.copy(tgt); moon.current.target.updateMatrixWorld(); moon.current.intensity = p.moonI * exp * 2.2;
    amb.current.color.copy(p.ambC); amb.current.intensity = p.amb * exp;
    // sky + fog
    if (dome.current) { const u = dome.current.uniforms; u.hor.value.copy(p.hor); u.zen.value.copy(p.zen); u.sunDir.value.copy(v.dir); u.glow.value.copy(p.sun).multiplyScalar(Math.max(0, p.sunI / 3)); }
    (scene.fog as THREE.FogExp2).color.copy(p.hor); scene.background = null;
    stars.current.visible = p.night > 0.6; stars.current.position.copy(state.camera.position);
    // environment: fade out, swap, fade in
    if (p.env !== envKey.current && envs.current[p.env]) { envFade.current = Math.max(0, envFade.current - dt * 3); if (envFade.current <= 0.02) { envKey.current = p.env; scene.environment = envs.current[p.env]!; } }
    else envFade.current = Math.min(1, envFade.current + dt * 3);
    scene.environmentIntensity = ENV_INTENSITY[envKey.current] * envFade.current * exp;
    const nightNow = p.night > 0.5; if (nightNow !== wasNight.current) { wasNight.current = nightNow; onNight(nightNow); }
  });
  return (<>
    <ambientLight ref={amb} />
    <directionalLight ref={sun} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-camera-far={4000} />
    <directionalLight ref={moon} color="#8CA0D0" />
    <Sky dome={dome} />
    <group ref={stars}><Stars radius={3000} depth={200} count={3000} factor={9} fade /></group>
  </>);
}

function Post({ night }: { night: boolean }) {
  const q = useApp((s) => s.quality);
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {q === 'high' ? <N8AO aoRadius={6} intensity={2.2} quality="low" /> : <></>}
      {night ? <Bloom luminanceThreshold={0.9} intensity={0.5} mipmapBlur /> : <></>}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  );
}

/** Smooth fly-to driven by the store, plus a gentle idle orbit on the home view. */
function CameraRig({ controls }: { controls: React.RefObject<OC | null> }) {
  const { camera } = useThree();
  const req = useApp((s) => s.cam);
  const anim = useRef<{ t: number; dur: number; p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3 } | null>(null);
  useEffect(() => { camera.position.set(...HOME.pos); controls.current?.target.set(...HOME.target); }, [camera, controls]);
  useEffect(() => {
    if (!req || !controls.current) return;
    anim.current = { t: 0, dur: req.dur ?? 2, p0: camera.position.clone(), p1: new THREE.Vector3(...req.pos), t0: controls.current.target.clone(), t1: new THREE.Vector3(...req.target) };
  }, [req, camera, controls]);
  useFrame((_, dt) => {
    const a = anim.current, c = controls.current; if (!a || !c) return;
    a.t = Math.min(1, a.t + dt / a.dur);
    const e = a.t < 0.5 ? 4 * a.t ** 3 : 1 - (-2 * a.t + 2) ** 3 / 2;
    camera.position.lerpVectors(a.p0, a.p1, e); c.target.lerpVectors(a.t0, a.t1, e); c.update();
    if (a.t >= 1) anim.current = null;
  });
  return null;
}

export function Scene() {
  const controls = useRef<OC | null>(null);
  const flyTo = useApp((s) => s.flyTo);
  const [night, setNight] = useState(false);
  useEffect(() => { (window as unknown as { hearthHome: () => void }).hearthHome = () => flyTo({ ...HOME, dur: 2 }); }, [flyTo]);
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ fov: 42, near: 2, far: 14000 }} gl={{ antialias: false, preserveDrawingBuffer: true }} onPointerMissed={() => useApp.getState().select(null)}>
      <Lights onNight={setNight} />
      <City />
      <OrbitControls ref={controls as never} makeDefault maxPolarAngle={Math.PI / 2.05} minDistance={40} maxDistance={2600} enableDamping dampingFactor={0.06} />
      <CameraRig controls={controls} />
      <Post night={night} />
    </Canvas>
  );
}
