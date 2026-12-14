'use client';
import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sky, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { City } from './City';
import { TOD } from './tod';
import { useApp } from '@/lib/store';
import type { OrbitControls as OC } from 'three-stdlib';

const HOME = { pos: [900, 520, -380] as [number, number, number], target: [40, 20, 330] as [number, number, number] };

function Lights() {
  const tod = useApp((s) => s.tod), p = TOD[tod];
  const sun = useRef<THREE.DirectionalLight>(null!), amb = useRef<THREE.AmbientLight>(null!);
  const { scene, gl } = useThree();
  const sunV = useRef(new THREE.Vector3()).current, col = useRef(new THREE.Color()).current;
  useEffect(() => { scene.fog = new THREE.Fog(p.fog, 300, p.fogFar); gl.toneMapping = THREE.ACESFilmicToneMapping;
    const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); /* local studio env for glass reflections (item 3 swaps in HDRIs) */
  }, [scene, gl]); // eslint-disable-line
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-2.2 * dt), [az, el] = p.sun, a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
    sunV.lerp(new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)), k);
    sun.current.position.set(sunV.x * 1500 + 200, Math.max(sunV.y, 0.05) * 1500, sunV.z * 1500 + 300);
    sun.current.color.lerp(col.set(p.sunColor), k);
    sun.current.intensity = THREE.MathUtils.lerp(sun.current.intensity, p.sunI, k);
    amb.current.intensity = THREE.MathUtils.lerp(amb.current.intensity, p.ambient, k);
    amb.current.color.lerp(col.set(p.ambientColor), k);
    const fog = scene.fog as THREE.Fog; fog.color.lerp(col.set(p.fog), k); fog.far = THREE.MathUtils.lerp(fog.far, p.fogFar, k);
    scene.background = fog.color; gl.toneMappingExposure = THREE.MathUtils.lerp(gl.toneMappingExposure, p.exposure, k);
  });
  const s = 1100;
  return (<>
    <ambientLight ref={amb} intensity={0.9} />
    <directionalLight ref={sun} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}
      shadow-camera-left={-s} shadow-camera-right={s} shadow-camera-top={s} shadow-camera-bottom={-s} shadow-camera-far={4000} target-position={[100, 0, 250]} />
    <SkyDome />
    {tod !== 'day' && <Stars radius={3000} depth={200} count={tod === 'night' ? 4000 : 1200} factor={9} fade />}
  </>);
}
function SkyDome() {
  const tod = useApp((s) => s.tod), [az, el] = TOD[tod].sun;
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(Math.max(el, -2));
  const night = tod === 'night' || tod === 'evening';
  return <Sky distance={9000} sunPosition={[Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)]} turbidity={night ? 12 : 6} rayleigh={night ? 0.3 : tod === 'golden' ? 3 : 1.4} mieCoefficient={0.006} mieDirectionalG={0.85} />;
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
    const e = a.t < 0.5 ? 4 * a.t ** 3 : 1 - (-2 * a.t + 2) ** 3 / 2; // easeInOutCubic
    camera.position.lerpVectors(a.p0, a.p1, e); c.target.lerpVectors(a.t0, a.t1, e); c.update();
    if (a.t >= 1) anim.current = null;
  });
  return null;
}

export function Scene() {
  const controls = useRef<OC | null>(null);
  const flyTo = useApp((s) => s.flyTo);
  useEffect(() => { (window as unknown as { hearthHome: () => void }).hearthHome = () => flyTo({ ...HOME, dur: 2 }); }, [flyTo]);
  return (
    <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 42, near: 2, far: 14000 }} gl={{ antialias: true, preserveDrawingBuffer: true }} onPointerMissed={() => useApp.getState().select(null)}>
      <Lights />
      <City />
      <OrbitControls ref={controls as never} maxPolarAngle={Math.PI / 2.05} minDistance={40} maxDistance={2600} enableDamping dampingFactor={0.06} />
      <CameraRig controls={controls} />
    </Canvas>
  );
}
