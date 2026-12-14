import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FLOOR_H } from '@/lib/data';

const BAY = 3.6;   // metres per window bay
/** Box whose UVs are scaled so the 4x4 window tile repeats at true building scale. Origin at base centre. */
export function towerGeo(w: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // BoxGeometry face order: +x,-x,+y,-y,+z,-z (4 verts each)
  const faces = [d, d, 0, 0, w, w];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v, u = uv.getX(i), vv = uv.getY(i);
    if (f === 2 || f === 3) uv.setXY(i, 0.02, 0.98); // roof/underside: sample plain spandrel corner
    else uv.setXY(i, (u * faces[f]) / (BAY * 4), (vv * h) / (FLOOR_H * 4));
  }
  return g;
}

export function kiccGeo(h: number) {
  const parts: THREE.BufferGeometry[] = [];
  const shaft = new THREE.CylinderGeometry(11, 12, h * 0.82, 24, 1); shaft.translate(0, h * 0.41, 0);
  const drum = new THREE.CylinderGeometry(22, 14, h * 0.18, 24, 1); drum.translate(0, h * 0.82 + h * 0.09, 0);
  const podium = new THREE.BoxGeometry(46, 14, 40); podium.translate(0, 7, 0);
  for (const g of [shaft, drum, podium]) {
    const n = g.attributes.position.count, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 6);
    parts.push(g);
  }
  return mergeGeometries(parts.map((p) => p.toNonIndexed()))!;
}

export { mergeGeometries };
