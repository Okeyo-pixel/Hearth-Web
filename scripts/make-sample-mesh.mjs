// Generates public/sample/room.glb — a tiny open-top office room used by the MOCK mesh provider.
import fs from 'node:fs';
const W = 8, D = 10, H = 3, v = [], idx = [];
const quad = (a, b, c, d) => { const k = v.length / 3; v.push(...a, ...b, ...c, ...d); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
quad([-W/2,0,-D/2],[W/2,0,-D/2],[W/2,0,D/2],[-W/2,0,D/2]);                  // floor
quad([-W/2,0,-D/2],[-W/2,H,-D/2],[W/2,H,-D/2],[W/2,0,-D/2]);                // back wall
quad([-W/2,0,D/2],[-W/2,H,D/2],[-W/2,H,-D/2],[-W/2,0,-D/2]);                // left wall
quad([W/2,0,-D/2],[W/2,H,-D/2],[W/2,H,D/2],[W/2,0,D/2]);                    // right wall
const pos = Buffer.from(new Float32Array(v).buffer), ind = Buffer.from(new Uint16Array(idx).buffer);
const pad = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
const bin = Buffer.concat([pad(pos), pad(ind)]);
const json = { asset: { version: '2.0', generator: 'hearth-sample' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'sample-office-room' }],
  materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.85, 0.83, 0.8, 1], roughnessFactor: 0.9, metallicFactor: 0 }, doubleSided: true }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
  accessors: [{ bufferView: 0, componentType: 5126, count: v.length / 3, type: 'VEC3', min: [-W/2, 0, -D/2], max: [W/2, H, D/2] }, { bufferView: 1, componentType: 5123, count: idx.length, type: 'SCALAR' }],
  bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: pos.length }, { buffer: 0, byteOffset: pad(pos).length, byteLength: ind.length }], buffers: [{ byteLength: bin.length }] };
const j = Buffer.from(JSON.stringify(json)); const jp = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 0x20)]);
const head = Buffer.alloc(12); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + jp.length + 8 + bin.length, 8);
const ch = (len, t) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.write(t, 4); return b; };
fs.writeFileSync('public/sample/room.glb', Buffer.concat([head, ch(jp.length, 'JSON'), jp, ch(bin.length, 'BIN\0'), bin]));
console.log('wrote public/sample/room.glb');
