import type { TimeOfDay } from '@/lib/types';
/** Lighting presets. sun = [azimuth°, elevation°]. */
export const TOD: Record<TimeOfDay, { label: string; sun: [number, number]; sunColor: string; sunI: number; ambient: number; ambientColor: string; fog: string; fogFar: number; windows: number; stars: number; lights: number; exposure: number }> = {
  day:     { label: 'Day',         sun: [140, 55], sunColor: '#fff4e0', sunI: 3.0, ambient: 0.9,  ambientColor: '#cfe2ff', fog: '#c6d8e8', fogFar: 5200, windows: 0,   stars: 0,   lights: 0,   exposure: 0.9 },
  golden:  { label: 'Golden hour', sun: [250, 9],  sunColor: '#ffb066', sunI: 3.4, ambient: 0.5,  ambientColor: '#ffd2a8', fog: '#f0b88a', fogFar: 4200, windows: 0.5, stars: 0,   lights: 0.4, exposure: 0.95 },
  evening: { label: 'Evening',     sun: [270, -3], sunColor: '#ff7a5a', sunI: 0.5, ambient: 0.28, ambientColor: '#8a7fb8', fog: '#4d4668', fogFar: 3800, windows: 1.2, stars: 0.3, lights: 1,   exposure: 1.0 },
  night:   { label: 'Night',       sun: [270, -20],sunColor: '#6f86c8', sunI: 0.15,ambient: 0.16, ambientColor: '#4a5a9a', fog: '#0b1224', fogFar: 3400, windows: 1.8, stars: 1,   lights: 1,   exposure: 1.1 },
};
