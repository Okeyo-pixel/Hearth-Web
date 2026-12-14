import type { CameraShot } from './types';

/** In-browser renderer used when the video provider returns no clip (mock mode, or offline).
 *  Animates each still along its planned camera move with crossfades + a lower-third, recorded via MediaRecorder. */
export async function renderWalkthrough(opts: {
  photos: string[]; plan: CameraShot[]; title: string; sub: string;
  onProgress: (p: number) => void; canvas: HTMLCanvasElement;
}): Promise<string> {
  const { canvas, plan, title, sub } = opts, W = (canvas.width = 1280), H = (canvas.height = 720), ctx = canvas.getContext('2d')!;
  const imgs = await Promise.all(opts.photos.map((u) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; })));
  const total = plan.reduce((s, p) => s + p.seconds, 0), FADE = 0.8;
  const stream = canvas.captureStream(30), chunks: Blob[] = [];
  const mime = ['video/webm;codecs=vp9', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m))!;
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<string>((res) => (rec.onstop = () => res(URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }))))); 

  const draw = (img: HTMLImageElement, move: CameraShot['move'], t: number, alpha: number) => {
    const e = t * t * (3 - 2 * t), cover = Math.max(W / img.width, H / img.height);
    let z = 1.08, px = 0, py = 0;
    if (move === 'push-in') z = 1.04 + 0.16 * e; else if (move === 'pull-out') z = 1.2 - 0.16 * e;
    else if (move === 'pan-left') { z = 1.14; px = 0.5 - e; } else if (move === 'pan-right') { z = 1.14; px = e - 0.5; } else { z = 1.12; py = 0.5 - e; }
    const sw = img.width / z, sh = img.height / z;
    const sx = (img.width - sw) / 2 + px * (img.width - sw), sy = (img.height - sh) / 2 + py * (img.height - sh);
    ctx.globalAlpha = alpha; ctx.drawImage(img, Math.max(0, sx), Math.max(0, sy), sw, sh, 0, 0, W, H);
    void cover; ctx.globalAlpha = 1;
  };
  const start = performance.now();
  rec.start(250);
  await new Promise<void>((resolve) => {
    const frame = () => {
      const t = (performance.now() - start) / 1000; opts.onProgress(Math.min(1, t / total));
      if (t >= total) return resolve();
      let acc = 0; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      plan.forEach((s, i) => {
        const local = t - acc; acc += s.seconds;
        if (local < -FADE || local > s.seconds + FADE) return;
        const a = local < 0 ? 1 + local / FADE : local > s.seconds ? 1 - (local - s.seconds) / FADE : i === 0 || local > FADE ? 1 : Math.min(1, 0.4 + local / FADE);
        draw(imgs[s.photo % imgs.length], s.move, Math.min(1, Math.max(0, local / s.seconds)), Math.max(0, Math.min(1, a)));
      });
      // vignette + lower-third
      const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
      const slide = Math.min(1, t / 1.2), out = Math.max(0, Math.min(1, (total - t) / 1)), k = slide * out;
      ctx.globalAlpha = k; ctx.fillStyle = 'rgba(14,18,24,.72)'; ctx.fillRect(48 - (1 - k) * 60, H - 150, 560, 96);
      ctx.fillStyle = '#ffb347'; ctx.fillRect(48 - (1 - k) * 60, H - 150, 5, 96);
      ctx.fillStyle = '#fff'; ctx.font = '600 30px system-ui, sans-serif'; ctx.fillText(title, 72 - (1 - k) * 60, H - 108);
      ctx.fillStyle = '#d3d8de'; ctx.font = '20px system-ui, sans-serif'; ctx.fillText(sub, 72 - (1 - k) * 60, H - 76);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '600 16px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillText('HEARTH · SAMPLE DATA', W - 40, 44); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    };
    frame();
  });
  rec.stop(); stream.getTracks().forEach((t) => t.stop());
  return done;
}
