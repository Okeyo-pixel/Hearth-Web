import type { CameraShot } from '@/lib/types';
import { storage } from './storage';

export type Photo = { name: string; data: Buffer; mime: string };
export type Ctx = { jobId: string; photos: Photo[]; plan: CameraShot[]; prompt: string; progress: (pct: number, msg: string) => void };

/** Image(s) -> cinematic walkthrough clip. Return no videoUrl to let the browser render the cut from stills. */
export interface VideoProvider { name: string; generate(c: Ctx): Promise<{ videoUrl?: string }> }
/** Image(s) -> 3D mesh / splat. */
export interface MeshProvider { name: string; reconstruct(c: Ctx): Promise<{ meshUrl?: string }> }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------- MOCK (default: free, offline, no keys) ----------
const mockVideo: VideoProvider = {
  name: 'mock',
  async generate(c) { c.progress(60, 'Mock video: browser will render a sample cut from your stills'); await sleep(600); return {}; },
};
const mockMesh: MeshProvider = {
  name: 'mock',
  async reconstruct(c) { c.progress(30, 'Mock mesh: returning bundled sample room'); await sleep(600); return { meshUrl: '/sample/room.glb' }; },
};

// ---------- fal.ai (paid, pay-per-use). Models are env-configurable; verify the current schema in fal's docs. ----------
async function falRun(model: string, input: unknown, onTick: (s: string) => void): Promise<any> {
  const key = process.env.FAL_KEY; if (!key) throw new Error('FAL_KEY not set');
  const h = { Authorization: `Key ${key}`, 'Content-Type': 'application/json' };
  const sub = await fetch(`https://queue.fal.run/${model}`, { method: 'POST', headers: h, body: JSON.stringify(input) });
  if (!sub.ok) throw new Error(`fal submit ${sub.status}: ${await sub.text()}`);
  const { status_url, response_url } = await sub.json();
  for (let i = 0; i < 180; i++) {
    const st = await (await fetch(status_url, { headers: h })).json(); onTick(st.status);
    if (st.status === 'COMPLETED') return (await fetch(response_url, { headers: h })).json();
    if (st.status === 'FAILED' || st.error) throw new Error('fal job failed');
    await sleep(4000);
  }
  throw new Error('fal timeout');
}
const dataUri = (p: Photo) => `data:${p.mime};base64,${p.data.toString('base64')}`;
const falVideo: VideoProvider = {
  name: 'fal',
  async generate(c) {
    const out = await falRun(process.env.FAL_VIDEO_MODEL ?? 'fal-ai/kling-video/v2.1/standard/image-to-video',
      { prompt: c.prompt, image_url: dataUri(c.photos[0]), duration: '5' }, (s) => c.progress(60, `fal video: ${s}`));
    const url: string | undefined = out?.video?.url; if (!url) throw new Error('fal returned no video');
    const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
    return { videoUrl: await storage.put(`${c.jobId}/walkthrough.mp4`, buf) };
  },
};
const falMesh: MeshProvider = {
  name: 'fal',
  async reconstruct(c) {
    const out = await falRun(process.env.FAL_MESH_MODEL ?? 'fal-ai/hunyuan3d/v2', { input_image_url: dataUri(c.photos[0]) }, (s) => c.progress(35, `fal mesh: ${s}`));
    const url: string | undefined = out?.model_mesh?.url; if (!url) throw new Error('fal returned no mesh');
    return { meshUrl: await storage.put(`${c.jobId}/room.glb`, Buffer.from(await (await fetch(url)).arrayBuffer())) };
  },
};

const notYet = (n: string) => ({ name: n, generate: async () => { throw new Error(`${n} provider not implemented yet — use mock or fal`); }, reconstruct: async () => { throw new Error(`${n} provider not implemented yet — use mock or fal`); } });
const VIDEO: Record<string, VideoProvider> = { mock: mockVideo, fal: falVideo, replicate: notYet('replicate'), local: notYet('local (ComfyUI)') };
const MESH: Record<string, MeshProvider> = { mock: mockMesh, fal: falMesh, replicate: notYet('replicate'), local: notYet('local (ComfyUI)') };
export const videoProvider = () => VIDEO[process.env.HEARTH_VIDEO_PROVIDER ?? 'mock'] ?? mockVideo;
export const meshProvider = () => MESH[process.env.HEARTH_MESH_PROVIDER ?? 'mock'] ?? mockMesh;
