import * as THREE from 'three';
import type { TimeOfDay } from '@/lib/types';

/** Continuous time-of-day model. Keyframes from the style brief; interpolated smoothly. Hour domain 5..22. */
export const HOUR_MIN = 5, HOUR_MAX = 22;
export const PRESET_HOUR: Record<TimeOfDay, number> = { day: 12, golden: 17.5, evening: 19, night: 22 };
export const TOD: Record<TimeOfDay, { label: string }> = { day: { label: 'Day' }, golden: { label: 'Golden hour' }, evening: { label: 'Evening' }, night: { label: 'Night' } };

type K = { h: number; el: number; az: number; sun: string; sunI: number; moonI: number; amb: number; ambC: string; hor: string; zen: string; exp: number };
const KEYS: K[] = [
  { h: 5,    el: -20, az: 100, sun: '#000000', sunI: 0,   moonI: 0.25, amb: 0.5,  ambC: '#5a6cb0', hor: '#1C2540', zen: '#0B1020', exp: 0.8 },
  { h: 7,    el: 10,  az: 100, sun: '#FFD8A8', sunI: 1.6, moonI: 0,    amb: 0.6,  ambC: '#ffe0c0', hor: '#F2C9A0', zen: '#8FB0D6', exp: 1.0 },
  { h: 12,   el: 70,  az: 160, sun: '#FFFFFF', sunI: 3.0, moonI: 0,    amb: 0.7,  ambC: '#cfe2ff', hor: '#BFD8EA', zen: '#5E93C9', exp: 0.9 },
  { h: 17.5, el: 8,   az: 255, sun: '#FFB070', sunI: 2.2, moonI: 0,    amb: 0.55, ambC: '#ffd2a8', hor: '#F6C08A', zen: '#8FA3C7', exp: 1.1 },
  { h: 19,   el: -4,  az: 262, sun: '#FF8A5A', sunI: 0.6, moonI: 0.4,  amb: 0.5,  ambC: '#8a7fb8', hor: '#6B5A7A', zen: '#25304F', exp: 1.0 },
  { h: 22,   el: -20, az: 270, sun: '#000000', sunI: 0,   moonI: 0.25, amb: 0.5,  ambC: '#5a6cb0', hor: '#1C2540', zen: '#0B1020', exp: 0.8 },
];
const C = (s: string) => new THREE.Color(s);
const lerpC = (a: string, b: string, t: number) => C(a).lerp(C(b), t);
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function paramsAt(h: number) {
  h = Math.min(HOUR_MAX, Math.max(HOUR_MIN, h));
  let i = KEYS.length - 2; for (let k = 0; k < KEYS.length - 1; k++) if (h <= KEYS[k + 1].h) { i = k; break; }
  const a = KEYS[i], b = KEYS[i + 1], t = (h - a.h) / (b.h - a.h), L = (x: number, y: number) => x + (y - x) * t;
  const el = L(a.el, b.el);
  const night = h >= 12 ? sm(17.8, 19.3, h) : 1 - sm(5.5, 7.0, h);
  return { el, az: L(a.az, b.az), sun: lerpC(a.sun, b.sun, t), sunI: L(a.sunI, b.sunI) * Math.min(1, Math.max(0, (el + 1) / 6)), moonI: L(a.moonI, b.moonI),
    amb: L(a.amb, b.amb), ambC: lerpC(a.ambC, b.ambC, t), hor: lerpC(a.hor, b.hor, t), zen: lerpC(a.zen, b.zen, t), exp: L(a.exp, b.exp), night,
    env: (h >= 7.5 && h < 16.5 ? 'day' : h >= 16.5 && h < 19.5 ? 'dusk' : 'night') as 'day' | 'dusk' | 'night' };
}
export const nearestTod = (h: number): TimeOfDay => (Object.keys(PRESET_HOUR) as TimeOfDay[]).reduce((a, k) => (Math.abs(PRESET_HOUR[k] - h) < Math.abs(PRESET_HOUR[a] - h) ? k : a));
export const clock = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;
export const phaseLabel = (h: number) => (h < 6.5 ? 'Night' : h < 9 ? 'Morning' : h < 16 ? 'Daytime' : h < 18.5 ? 'Golden hour' : h < 19.8 ? 'Dusk' : 'Night');

/** Live values written by the lights each frame and read by buildings / traffic (no React re-render). */
export const live = { night: 0, hour: 12 };
