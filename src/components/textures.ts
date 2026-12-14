import * as THREE from 'three';
import { rng } from '@/lib/data';

/** Tile = 4 bays x 4 floors. Returns [albedo, emissive] canvas textures. Window grid is procedural, no image assets. */
export function makeWindowTextures() {
  const S = 256, cell = S / 4;
  const a = document.createElement('canvas'); a.width = a.height = S;
  const e = document.createElement('canvas'); e.width = e.height = S;
  const ca = a.getContext('2d')!, ce = e.getContext('2d')!;
  ca.fillStyle = '#c9ccd0'; ca.fillRect(0, 0, S, S);       // concrete / curtain-wall spandrel
  ce.fillStyle = '#000'; ce.fillRect(0, 0, S, S);
  const r = rng(7);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * cell + 6, y = j * cell + 10, w = cell - 12, h = cell - 24;
    const g = ca.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#5d7f99'); g.addColorStop(1, '#27394a');
    ca.fillStyle = g; ca.fillRect(x, y, w, h);
    ca.fillStyle = 'rgba(255,255,255,.18)'; ca.fillRect(x, y, w, 3);
    if (r() < 0.55) { // lit office at night
      ce.fillStyle = r() < 0.7 ? '#ffd9a0' : '#bfe0ff'; ce.fillRect(x, y, w, h);
    }
  }
  const mk = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: mk(a, true), emissiveMap: mk(e, true) };
}

export function makeRoadTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#2b2d31'; g.fillRect(0, 0, 64, 256);
  g.fillStyle = '#d8d8d0';
  g.fillRect(2, 0, 2, 256); g.fillRect(60, 0, 2, 256);                 // edge lines
  g.fillStyle = '#e9c24a'; for (let y = 0; y < 256; y += 64) g.fillRect(31, y, 2, 36); // dashed centre
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
