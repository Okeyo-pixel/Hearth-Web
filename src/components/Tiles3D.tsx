'use client';
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { TilesRenderer } from '3d-tiles-renderer/three';
import { CesiumIonAuthPlugin, GLTFExtensionsPlugin, ReorientationPlugin } from '3d-tiles-renderer/plugins';
import { paramsAt } from './tod';
import { useApp } from '@/lib/store';

const ORIGIN = { lat: -1.2842, lon: 36.8205 }; // same origin as the OSM scene (x = east, z = south)

// Google tiles use ellipsoid heights. Nairobi CBD is ~1,660 m above sea level, so anchor the scene origin there
// (otherwise the real city floats ~1.6 km above the OSM ground plane / camera). Tune if the ground looks off.
const ORIGIN_HEIGHT = 1658; // measured: the tile ground at the CBD sat ~8 m above y=0 with 1650

// Detail. errorTarget is the screen-space error (px) a tile may have before its children load: the library default is 16
// (Google's plugin uses 20), which is what made the ground a blurry stretched photo. Lower = sharper but more tiles/memory.
// Close in (a building selected, camera low) we go finer still.
const ERROR_FAR = 12, ERROR_MID = 5, ERROR_NEAR = 2, MID_DIST = 900, NEAR_DIST = 450; // by camera-to-pivot distance (m)
const GIB = 1024 ** 3;

/** Share of the time-of-day sun colour mixed into the (unlit) imagery: keeps the golden/evening mood without repainting the photo orange. */
const TINT_MIX = 0.18;

/** Google 3D is optional: any failure switches it off and the page keeps rendering Studio 3D, with a short notice. */
const giveUp = (why: unknown) => { const m = (why instanceof Error ? why.message : String(why)).slice(0, 100) || 'unknown error'; console.error('HEARTH Google 3D failed:', why); useApp.getState().setTiles({ on: false, error: m }); };

/** Optional Google Photorealistic 3D Tiles via Cesium ion. Only mounted when /api/tiles-config says a token exists and the user switched it on. */
export function Tiles3D({ token, assetId }: { token: string; assetId: string }) {
  const { scene, camera, gl, controls } = useThree(); const ref = useRef<TilesRenderer | null>(null);
  const mats = useRef(new Set<THREE.MeshBasicMaterial>()).current, tint = useRef(new THREE.Color()).current, tgt = useRef(new THREE.Vector3()).current;
  useEffect(() => {
    const tiles = new TilesRenderer();
    const draco = new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    tiles.registerPlugin(new CesiumIonAuthPlugin({ apiToken: token, assetId, autoRefreshToken: true }));
    tiles.registerPlugin(new GLTFExtensionsPlugin({ dracoLoader: draco }));
    tiles.registerPlugin(new ReorientationPlugin({ lat: (ORIGIN.lat * Math.PI) / 180, lon: (ORIGIN.lon * Math.PI) / 180, height: ORIGIN_HEIGHT, recenter: true }));
    tiles.errorTarget = ERROR_FAR; // set AFTER the plugins: the auth plugin overrides it with its own default
    tiles.maxDepth = Infinity; tiles.loadSiblings = true;
    // Larger cache than the default (0.4 GiB / 8000 tiles), which evicts the fine tiles as soon as you look around. Tune the renderer's own cache in place: it carries the unload-priority callback.
    const lru = tiles.lruCache; lru.minSize = 6000; lru.maxSize = 12000; lru.minBytesSize = 0.5 * GIB; lru.maxBytesSize = 0.8 * GIB;
    tiles.downloadQueue.maxJobsPerOrigin = 12; tiles.parseQueue.maxJobs = 4;
    tiles.setCamera(camera); tiles.setResolutionFromRenderer(camera, gl);
    // Photogrammetry textures already contain baked sun and shadow. Lighting them again with the scene's orange sun, ambient and
    // env map (as MeshStandardMaterial does) washes the whole view orange and hides detail, so draw them unlit; a mild tint is applied per frame.
    const onModel = ({ scene: s }: { scene: THREE.Object3D }) => s.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const old = m.material as THREE.MeshStandardMaterial, mb = new THREE.MeshBasicMaterial({ map: old.map, side: THREE.FrontSide, fog: true, vertexColors: false });
      if (old.map) old.map.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      m.material = mb; m.castShadow = false; m.receiveShadow = false; mats.add(mb); old.dispose();
    });
    const onDispose = ({ scene: s }: { scene: THREE.Object3D }) => s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) mats.delete(m.material as THREE.MeshBasicMaterial); });
    tiles.addEventListener('load-model', onModel as never); tiles.addEventListener('dispose-model', onDispose as never);
    // tileset itself unreachable (bad token / network): nothing will ever render, so leave Google mode. Single failed tiles are ignored.
    const onLoadError = (e: { tile: unknown; error: unknown }) => { if (!e.tile) giveUp(e.error); };
    tiles.addEventListener('load-error', onLoadError as never);
    // the whole canvas lost its WebGL context (GPU reset / memory pressure): drop the heavy tiles layer so Studio 3D can recover
    const el = gl.domElement, onLost = () => giveUp('graphics context was lost');
    el.addEventListener('webglcontextlost', onLost);
    scene.add(tiles.group); ref.current = tiles;
    (window as unknown as { __hearthTiles: TilesRenderer }).__hearthTiles = tiles;
    return () => { el.removeEventListener('webglcontextlost', onLost); tiles.removeEventListener('load-error', onLoadError as never); tiles.removeEventListener('load-model', onModel as never); tiles.removeEventListener('dispose-model', onDispose as never); scene.remove(tiles.group); tiles.dispose(); draco.dispose(); mats.clear(); ref.current = null; };
  }, [token, assetId, scene, camera, gl, mats]);
  useFrame(() => {
    const t = ref.current; if (!t) return;
    try {
    const c = controls as unknown as { getTarget?: (v: THREE.Vector3) => THREE.Vector3 } | null; // zoomed in on something (selected building, or user dollied close): finest tiles
    const d = c?.getTarget ? camera.position.distanceTo(c.getTarget(tgt)) : Infinity;
    t.errorTarget = d < NEAR_DIST ? ERROR_NEAR : d < MID_DIST ? ERROR_MID : ERROR_FAR;
    t.setCamera(camera); t.setResolutionFromRenderer(camera, gl); t.update();
    const p = paramsAt(useApp.getState().hour), day = 1 - p.night; // dim at night, light sun-coloured tint otherwise
    tint.set(0xffffff).lerp(p.sun.clone().lerp(new THREE.Color(0xffffff), 0.35), TINT_MIX * day).multiplyScalar(0.28 + 0.72 * day);
    mats.forEach((m) => m.color.copy(tint));
    } catch (e) { giveUp(e); } // errors in a frame callback are not seen by React boundaries
  });
  return null;
}
