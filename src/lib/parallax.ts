import * as THREE from 'three';
import type { DrawShot } from './kenburns';

/** Free 2.5D walkthrough: monocular depth (Depth Anything V2 small, runs in the browser via transformers.js; model is
 *  downloaded from Hugging Face on first use and cached by the browser) -> displaced mesh -> camera moves with real parallax. */
let pipe: ((url: string) => Promise<{ depth: { data: Uint8Array | Float32Array; width: number; height: number } }>) | null = null;

export async function loadDepth(urls: string[], status: (m: string) => void) {
  if (!pipe) {
    status('Loading depth model (first run downloads ~30–100 MB)…');
    const { pipeline } = await import('@huggingface/transformers');
    pipe = (await pipeline('depth-estimation', 'onnx-community/depth-anything-v2-small', { dtype: 'q8' as never })) as unknown as typeof pipe;
  }
  const out: { data: Uint8Array | Float32Array; width: number; height: number }[] = [];
  for (let i = 0; i < urls.length; i++) { status(`Estimating depth ${i + 1}/${urls.length}…`); out.push((await pipe!(urls[i])).depth); }
  return out;
}

export function parallaxDrawer(imgs: HTMLImageElement[], depths: { data: Uint8Array | Float32Array; width: number; height: number }[]): { draw: DrawShot; dispose: () => void } {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1280, 720, false);
  const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 20);
  const shots = imgs.map((img, i) => {
    const d = depths[i], max = Math.max(...Array.from(d.data as ArrayLike<number>).slice(0, 4096)) > 1 ? 255 : 1;
    const dt = new THREE.DataTexture(Uint8Array.from(d.data as ArrayLike<number>, (v) => Math.round((v / max) * 255)), d.width, d.height, THREE.RedFormat);
    dt.needsUpdate = true; dt.minFilter = dt.magFilter = THREE.LinearFilter;
    const map = new THREE.Texture(img); map.needsUpdate = true; map.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, depth: { value: dt }, k: { value: 0.55 } },
      vertexShader: 'uniform sampler2D depth; uniform float k; varying vec2 vUv; void main(){ vUv=uv; float d=texture2D(depth,uv).r; vec3 p=position; p.z += (d-0.5)*k; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);} ',
      fragmentShader: 'uniform sampler2D map;\nvarying vec2 vUv;\nvoid main(){\n gl_FragColor = texture2D(map, vUv);\n #include <colorspace_fragment>\n}',
    });
    const scene = new THREE.Scene(); const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * (16 / 9) * 1.0, 2, 200, 112), mat); scene.add(m);
    return { scene, mat, map, dt, geo: m.geometry };
  });
  const draw: DrawShot = (ctx, s, t, alpha) => {
    const e = t * t * (3 - 2 * t), sh = shots[s.photo % shots.length];
    // Camera starts ~framing the plane; moves are small to avoid exposing stretched edges.
    let x = 0, y = 0, z = 2.7;
    if (s.move === 'push-in') z = 2.85 - 0.45 * e; else if (s.move === 'pull-out') z = 2.4 + 0.45 * e;
    else if (s.move === 'pan-left') { x = 0.16 - 0.32 * e; z = 2.6; } else if (s.move === 'pan-right') { x = -0.16 + 0.32 * e; z = 2.6; } else { y = -0.08 + 0.16 * e; z = 2.6; }
    cam.position.set(x, y, z); cam.lookAt(0, 0, 0); r.render(sh.scene, cam);
    ctx.globalAlpha = alpha; ctx.drawImage(r.domElement, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.globalAlpha = 1;
  };
  return { draw, dispose: () => { shots.forEach((s) => { s.map.dispose(); s.dt.dispose(); s.mat.dispose(); s.geo.dispose(); }); r.dispose(); } };
}
