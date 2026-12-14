import { randomUUID } from 'node:crypto';
import type { CameraShot, Job } from '@/lib/types';
import { listings, heroById } from '@/lib/data';
import { enhancer, meshProvider, videoProvider, type Photo } from './providers';
import { storage } from './storage';

/** In-memory queue (survives dev hot-reload via globalThis). Swap for BullMQ/Redis when deploying. */
const g = globalThis as unknown as { __hearthJobs?: Map<string, Job> };
const jobs = (g.__hearthJobs ??= new Map());
export const getJob = (id: string) => jobs.get(id);

const MOVES: CameraShot['move'][] = ['push-in', 'pan-right', 'pull-out', 'pan-left', 'rise'];
const MOVE_TEXT: Record<CameraShot['move'], string> = { 'push-in': 'slow dolly push-in', 'pull-out': 'slow dolly pull-out', 'pan-left': 'smooth pan left', 'pan-right': 'smooth pan right', rise: 'gentle crane rise' };

/** Total runtime 15–45 s, split across stills. */
export function planShots(n: number, suite: string): CameraShot[] {
  const per = Math.min(45, Math.max(15, n * 6)) / n;
  return Array.from({ length: n }, (_, i) => ({ photo: i, move: MOVES[i % MOVES.length], seconds: +per.toFixed(1),
    prompt: `Photorealistic cinematic real-estate walkthrough of a premium Nairobi CBD office (${suite}), ${MOVE_TEXT[MOVES[i % MOVES.length]]}, natural daylight, steady camera, no people` }));
}

export async function createJob(listingId: string, photos: Photo[]): Promise<Job> {
  const l = listings.find((x) => x.id === listingId); if (!l) throw new Error('unknown listing');
  const id = randomUUID().slice(0, 8);
  const urls = await Promise.all(photos.map((p, i) => storage.put(`${id}/photo-${i}${p.name.match(/\.\w+$/)?.[0] ?? '.jpg'}`, p.data)));
  const job: Job = { id, listingId, provider: { video: videoProvider().name, mesh: meshProvider().name }, stage: 'queued', progress: 0, message: 'Queued', photos: urls, cameraPlan: planShots(photos.length, l.suite) };
  jobs.set(id, job);
  void run(job, photos, l.suite, heroById(l.buildingId).name);
  return job;
}

async function run(job: Job, photos: Photo[], suite: string, building: string) {
  const set = (stage: Job['stage'], progress: number, message: string) => Object.assign(job, { stage, progress, message });
  const ctx: import('./providers').Ctx = { jobId: job.id, photos, plan: job.cameraPlan, prompt: `${job.cameraPlan[0].prompt}. Building: ${building}.`, progress: (p: number, m: string) => set(job.stage, p, m) };
  try {
    set('ingest', 10, `Ingesting ${photos.length} still${photos.length > 1 ? 's' : ''}`);
    const en = enhancer();
    if (en.name !== 'mock') {
      set('ingest', 15, `Enhancing stills (${en.name})`);
      const better = await en.enhance(ctx);
      job.originalPhotos = job.photos;
      job.photos = await Promise.all(better.map((p, i) => storage.put(`${job.id}/enhanced-${i}${p.mime.includes('png') ? '.png' : '.jpg'}`, p.data)));
      ctx.photos = better;
    }
    set('reconstruct', 25, 'Reconstructing 3D proxy'); const mesh = await meshProvider().reconstruct(ctx); job.meshUrl = mesh.meshUrl;
    set('camera-path', 50, 'Planning camera path');
    set('render', 60, 'Rendering walkthrough'); const v = await videoProvider().generate(ctx); job.videoUrl = v.videoUrl;
    set('done', 100, 'Ready');
  } catch (e) { Object.assign(job, { stage: 'error', error: (e as Error).message, message: 'Failed' }); }
}
