'use client';
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { TilesRenderer } from '3d-tiles-renderer/three';
import { CesiumIonAuthPlugin, GLTFExtensionsPlugin, ReorientationPlugin } from '3d-tiles-renderer/plugins';

const ORIGIN = { lat: -1.2842, lon: 36.8205 }; // same origin as the OSM scene (x = east, z = south)

// Google tiles use ellipsoid heights. Nairobi CBD is ~1,660 m above sea level, so anchor the scene origin there
// (otherwise the real city floats ~1.6 km above the OSM ground plane / camera). Tune if the ground looks off.
const ORIGIN_HEIGHT = 1650;

/** Optional Google Photorealistic 3D Tiles via Cesium ion. Only mounted when /api/tiles-config says a token exists and the user switched it on. */
export function Tiles3D({ token, assetId }: { token: string; assetId: string }) {
  const { scene, camera, gl } = useThree(); const ref = useRef<TilesRenderer | null>(null);
  useEffect(() => {
    const tiles = new TilesRenderer();
    const draco = new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    tiles.registerPlugin(new CesiumIonAuthPlugin({ apiToken: token, assetId, autoRefreshToken: true }));
    tiles.registerPlugin(new GLTFExtensionsPlugin({ dracoLoader: draco }));
    tiles.registerPlugin(new ReorientationPlugin({ lat: (ORIGIN.lat * Math.PI) / 180, lon: (ORIGIN.lon * Math.PI) / 180, height: ORIGIN_HEIGHT, recenter: true }));
    tiles.setCamera(camera); tiles.setResolutionFromRenderer(camera, gl);
    scene.add(tiles.group); ref.current = tiles;
    return () => { scene.remove(tiles.group); tiles.dispose(); draco.dispose(); ref.current = null; };
  }, [token, assetId, scene, camera, gl]);
  useFrame(() => { const t = ref.current; if (!t) return; t.setCamera(camera); t.setResolutionFromRenderer(camera, gl); t.update(); });
  return null;
}
