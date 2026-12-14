import fixWebmDuration from 'fix-webm-duration';
import type { CameraShot } from './types';

export type DrawShot = (ctx: CanvasRenderingContext2D, shot: CameraShot, t: number, alpha: number) => void;
export type CutOpts = { plan: CameraShot[]; title: string; sub: string; onProgress: (p: number) => void; canvas: HTMLCanvasElement; draw: DrawShot };

export const loadImages = (urls: string[]) => Promise.all(urls.map((u) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; })));

/** Classic pan/zoom (Ken Burns) shot drawer. Fallback when depth estimation is unavailable. */
export function kenBurnsDrawer(imgs: HTMLImageElement[]): DrawShot {
  return (ctx, s, t, alpha) => {
    const img = imgs[s.photo % imgs.length], W = ctx.canvas.width, H = ctx.canvas.height, e = t * t * (3 - 2 * t);
    let z = 1.08, px = 0, py = 0;
    if (s.move === 'push-in') z = 1.04 + 0.16 * e; else if (s.move === 'pull-out') z = 1.2 - 0.16 * e;
    else if (s.move === 'pan-left') { z = 1.14; px = 0.5 - e; } else if (s.move === 'pan-right') { z = 1.14; px = e - 0.5; } else { z = 1.12; py = 0.5 - e; }
    const sw = img.width / z, sh = img.height / z;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, Math.max(0, (img.width - sw) / 2 + px * (img.width - sw)), Math.max(0, (img.height - sh) / 2 + py * (img.height - sh)), sw, sh, 0, 0, W, H);
    ctx.globalAlpha = 1;
  };
}

/** Records the planned shots (crossfaded, with vignette + lower-third) to WebM via MediaRecorder, then fixes the WebM duration header. */
export async function renderCut(o: CutOpts): Promise<string> {
  const { canvas, plan, title, sub } = o, W = (canvas.width = 1280), H = (canvas.height = 720), ctx = canvas.getContext('2d')!;
  const total = plan.reduce((s, p) => s + p.seconds, 0), FADE = 0.8;
  const stream = canvas.captureStream(30), chunks: Blob[] = [];
  const mime = ['video/webm;codecs=vp9', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m))!;
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const raw = new Promise<Blob>((res) => (rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' }))));
  const start = performance.now();
  rec.start(250);
  await new Promise<void>((resolve) => {
    const frame = () => {
      const t = (performance.now() - start) / 1000; o.onProgress(Math.min(1, t / total));
      if (t >= total) return resolve();
      let acc = 0; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      plan.forEach((s, i) => {
        const local = t - acc; acc += s.seconds;
        if (local < -FADE || local > s.seconds + FADE) return;
        const a = local < 0 ? 1 + local / FADE : local > s.seconds ? 1 - (local - s.seconds) / FADE : i === 0 || local > FADE ? 1 : Math.min(1, 0.4 + local / FADE);
        o.draw(ctx, s, Math.min(1, Math.max(0, local / s.seconds)), Math.max(0, Math.min(1, a)));
      });
      const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
      const k = Math.min(1, t / 1.2) * Math.max(0, Math.min(1, (total - t) / 1)), dx = (1 - k) * 60;
      ctx.globalAlpha = k; ctx.fillStyle = 'rgba(14,18,24,.72)'; ctx.fillRect(48 - dx, H - 150, 560, 96);
      ctx.fillStyle = '#ffb347'; ctx.fillRect(48 - dx, H - 150, 5, 96);
      ctx.fillStyle = '#fff'; ctx.font = '600 30px system-ui, sans-serif'; ctx.fillText(title, 72 - dx, H - 108);
      ctx.fillStyle = '#d3d8de'; ctx.font = '20px system-ui, sans-serif'; ctx.fillText(sub, 72 - dx, H - 76);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '600 16px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillText('HEARTH · SAMPLE DATA', W - 40, 44); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    };
    frame();
  });
  rec.stop(); stream.getTracks().forEach((t) => t.stop());
  const blob = await raw;
  return new Promise((res) => fixWebmDuration(blob, total * 1000, (fixed: Blob) => res(URL.createObjectURL(fixed))));
}
