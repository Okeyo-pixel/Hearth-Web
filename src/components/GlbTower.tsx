'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/** Hero id -> file slug in /public/models/<slug>.glb (see "Studio 3D models" in PROGRESS.md for the spec). */
export const GLB_SLUG: Record<string, string> = {
  kicc: 'kicc', 'times-tower': 'times-tower', 'britam-tower': 'britam-tower', 'uap-tower': 'uap-old-mutual',
  'anniversary-towers': 'anniversary-towers', 'icea-building': 'icea-building',
};
const DRACO = 'https://www.gstatic.com/draco/versioned/decoders/1.5.7/';
const exists = new Map<string, Promise<boolean>>();
/** Cheap existence probe so a missing .glb never reaches useGLTF (which would throw): resolves false on 404 / network error / HTML fallback. */
const probe = (url: string) => { let p = exists.get(url); if (!p) { p = fetch(url, { method: 'HEAD' }).then((r) => r.ok && !(r.headers.get('content-type') ?? '').includes('text/html')).catch(() => false); exists.set(url, p); } return p; };

function Model({ url }: { url: string }) {
  const gltf = useGLTF(url, DRACO);
  const obj = useMemo(() => { const o = gltf.scene.clone(true); o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }, [gltf]);
  return <primitive object={obj} />;
}

/** Renders /models/<slug>.glb when it exists; otherwise renders `fallback` (the procedural tower). Origin = footprint centroid at ground level. */
export function GlbTower({ heroId, fallback }: { heroId: string; fallback: React.ReactNode }) {
  const slug = GLB_SLUG[heroId], url = slug ? `/models/${slug}.glb` : '';
  const [ok, setOk] = useState(false);
  useEffect(() => { let on = true; if (url) void probe(url).then((v) => on && setOk(v)); return () => { on = false; }; }, [url]);
  return ok ? <Boundary fallback={fallback}><Suspense fallback={fallback}><Model url={url} /></Suspense></Boundary> : <>{fallback}</>;
}

import { Component, type ReactNode } from 'react';
class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { bad: boolean }> {
  state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.fallback : this.props.children; }
}
