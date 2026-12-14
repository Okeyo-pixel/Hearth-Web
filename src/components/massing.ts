import * as THREE from 'three';

/** Warm concrete palette from the style brief. */
export const PALETTE = ['#EFE9DC', '#D9CFBD', '#C2B9A9', '#E4DFD6', '#A9B3BA', '#CBBBA2', '#9DA6A8', '#F1EEE8'].map((c) => new THREE.Color(c));

/** Adds vertex colours (palette tone, roofs +6%) and per-building info (seed, height) to a non-indexed, y-up geometry. */
export function prepMassing(g: THREE.BufferGeometry, seed: number, h: number, base: THREE.Color) {
  const n = g.attributes.position.count, nor = g.attributes.normal, col = new Float32Array(n * 3), info = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const k = nor && nor.getY(i) > 0.9 ? 1.06 : 1;
    col[i * 3] = Math.min(1, base.r * k); col[i * 3 + 1] = Math.min(1, base.g * k); col[i * 3 + 2] = Math.min(1, base.b * k);
    info[i * 2] = seed; info[i * 2 + 1] = h;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aInfo', new THREE.BufferAttribute(info, 2));
  for (const a of ['uv', 'uv1']) g.deleteAttribute(a);
  return g;
}

/** Concrete massing material. uNight 0..1 darkens walls and lights a random 12–30% of floors per building (seeded). */
export function makeMassingMaterial() {
  const uNight = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uNight = uNight;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aInfo;\nvarying vec2 vInfo;\nvarying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo = aInfo;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uNight; varying vec2 vInfo; varying vec3 vWPos;
float hash1(float n){ return fract(sin(n) * 43758.5453); }
float gWin = 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= mix(0.68, 1.0, smoothstep(0.0, 9.0, vWPos.y));
{
  vec3 fn = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
  float isWall = 1.0 - step(0.5, abs(fn.y));
  float hs = vInfo.x, mid = step(14.0, vInfo.y);
  float fh = 3.2 + 1.0 * fract(hs * 5.13);                 // floor height varies per building
  float u = dot(vWPos.xz, normalize(vec2(-fn.z, fn.x) + 1e-5));
  float yf = fract(vWPos.y / fh), style = fract(hs * 9.7);
  float line = smoothstep(0.0, 0.06, yf) * (1.0 - smoothstep(0.94, 1.0, yf));       // 0 at floor lines
  float band = step(0.28, yf) * step(yf, 0.78);                                     // glazing strip
  float mull = step(0.08, fract(u / (2.4 + 1.6 * fract(hs * 3.3))));                // mullion gaps
  float f = style < 0.4 ? mix(0.78, 1.0, line)                                       // floor lines only
          : style < 0.75 ? mix(1.0, 0.66, band)                                      // ribbon windows
          : mix(1.0, 0.68, band * mull) * mix(0.85, 1.0, line);                      // grid of windows
  float fade = smoothstep(3.0, 8.0, vWPos.y);
  float wm = style < 0.4 ? 0.25 * (1.0 - line) : style < 0.75 ? band : band * mull;
  gWin = wm * isWall * mid * fade;
  vec3 gc = mix(vec3(0.13, 0.20, 0.27), vec3(0.15, 0.24, 0.22), fract(hs * 11.3));
  gc = mix(gc, vec3(0.27, 0.20, 0.13), step(0.86, fract(hs * 17.9)));          // occasional bronze glass
  diffuseColor.rgb *= mix(1.0, mix(0.9, 1.0, line), isWall * mid * fade);        // spandrel / slab edge
  diffuseColor.rgb = mix(diffuseColor.rgb, gc, gWin * 0.82);
}
diffuseColor.rgb *= mix(1.0, 0.3, uNight);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.1, gWin * (1.0 - uNight * 0.6));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.6, gWin);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  float seed = vInfo.x, h = vInfo.y;
  vec3 wn = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
  float wall = 1.0 - step(0.5, abs(wn.y));
  float fl = floor(vWPos.y / 3.5);
  float frac = mix(0.12, 0.30, fract(seed * 7.31));
  float col = floor((vWPos.x + vWPos.z) / 3.6);
  float hh = hash1(fl * 13.1 + col * 7.73 + seed * 91.7);
  float lit = step(hh, frac);
  float tall = step(14.0, h) * step(7.0, vWPos.y) * step(vWPos.y, h - 1.5);
  float yf = fract(vWPos.y / 3.5), xf = fract((vWPos.x + vWPos.z) / 3.6);
  float win = step(0.25, yf) * step(yf, 0.75) * step(0.12, xf) * step(xf, 0.88);
  float inten = (0.45 + 0.9 * fract(hh * 37.1)) * (0.7 + 0.6 * fract(seed * 3.7));
  vec3 wc = mix(vec3(1.0, 0.82, 0.58), vec3(0.8, 0.9, 1.0), step(0.8, fract(hh * 53.0)));
  totalEmissiveRadiance += wc * inten * uNight * lit * tall * wall * win;
}`);
  };
  return { mat, uNight };
}
export const nightAmount = (windows: number) => Math.min(1, Math.max(0, windows / 0.8));
