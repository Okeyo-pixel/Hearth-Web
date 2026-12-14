'use client';
import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, Bounds } from '@react-three/drei';
import { useApp } from '@/lib/store';
import { heroById, listings } from '@/lib/data';
import { renderWalkthrough } from '@/lib/kenburns';
import { kes, sqm } from '@/lib/format';
import type { Job } from '@/lib/types';

/** Rasterise the placeholder SVG stills to PNG Files so the sample flow exercises the same upload path as real photos. */
async function sampleStills(listingId: string): Promise<File[]> {
  return Promise.all([0, 1, 2].map(async (n) => {
    const img = new Image(); img.src = `/api/placeholder/${listingId}?n=${n}&v=2`; await img.decode();
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.getContext('2d')!.drawImage(img, 0, 0);
    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
    return new File([blob], `sample-${n + 1}.png`, { type: 'image/png' });
  }));
}
function Room({ url }: { url: string }) { const { scene } = useGLTF(url); return <primitive object={scene} />; }

export function WalkthroughPanel() {
  const { selected, floor, setPanel } = useApp();
  const l = listings.find((x) => x.buildingId === selected && x.floor === floor) ?? listings.find((x) => x.buildingId === selected)!;
  const b = heroById(l.buildingId);
  const [files, setFiles] = useState<File[]>([]), [job, setJob] = useState<Job | null>(null), [err, setErr] = useState('');
  const [video, setVideo] = useState<string | null>(null), [renderPct, setRenderPct] = useState(0), [tab, setTab] = useState<'video' | 'compare' | '3d'>('video');
  const canvas = useRef<HTMLCanvasElement>(null);
  const busy = !!job && job.stage !== 'done' && job.stage !== 'error' || (renderPct > 0 && renderPct < 1);

  const start = async (fs: File[]) => {
    setErr(''); setVideo(null); setRenderPct(0);
    const fd = new FormData(); fd.set('listingId', l.id); fs.forEach((f) => fd.append('photos', f));
    const r = await fetch('/api/jobs', { method: 'POST', body: fd }); const j = await r.json();
    if (!r.ok) return setErr(j.error ?? 'Upload failed');
    setJob(j); setFiles(fs);
  };
  // poll job
  useEffect(() => {
    if (!job || job.stage === 'done' || job.stage === 'error') return;
    const t = setInterval(async () => { const r = await fetch(`/api/jobs/${job.id}`); if (r.ok) setJob(await r.json()); }, 600);
    return () => clearInterval(t);
  }, [job]);
  // when the job is done: use provider clip, else render the cut in the browser
  useEffect(() => {
    if (job?.stage !== 'done' || video) return;
    if (job.videoUrl) { setVideo(job.videoUrl); return; }
    renderWalkthrough({ photos: job.photos, plan: job.cameraPlan, title: `${b.name} · Floor ${l.floor}`, sub: `${sqm(l.nla)} · ${l.fitOut} · ${kes(l.rentPerSqm)}/sqm`, canvas: canvas.current!, onProgress: setRenderPct })
      .then((u) => { setVideo(u); setRenderPct(1); }).catch((e) => setErr(String(e)));
  }, [job, video, b.name, l]);

  const rendering = job?.stage === 'done' && !video;
  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && setPanel('none')}>
      <section className="panel">
        <button className="x" onClick={() => setPanel('none')} aria-label="Close">×</button>
        <div className="eyebrow">Photo → walkthrough · providers: video <b>{job?.provider.video ?? 'mock'}</b> · mesh <b>{job?.provider.mesh ?? 'mock'}</b></div>
        <h2>{b.name} — Floor {l.floor}</h2>
        {!job && (
          <div className="drop">
            <p>Upload 1–12 still photos of the office (JPG/PNG/WebP), or use sample stills.</p>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
            <div className="row">
              <button className="cta" disabled={!files.length} onClick={() => start(files)}>Generate from {files.length || 0} photo{files.length === 1 ? '' : 's'}</button>
              <button onClick={async () => start(await sampleStills(l.id))}>Use sample stills</button>
            </div>
          </div>
        )}
        {err && <p className="err">{err}</p>}
        {job && !video && <div className="prog"><div style={{ width: `${rendering ? 90 + renderPct * 10 : job.progress}%` }} /><span>{rendering ? `Rendering cut in browser… ${Math.round(renderPct * 100)}%` : job.message}</span></div>}
        <div className="tabs">{(['video', 'compare', '3d'] as const).map((t) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t === 'video' ? 'Walkthrough' : t === 'compare' ? 'Stills vs video' : '3D proxy'}</button>)}</div>
        <div className={`stage ${tab}`}>
          {tab !== '3d' && (
            <div className="vid">
              {/* Canvas shows live while the browser renders; the finished clip replaces it */}
              <canvas ref={canvas} style={{ display: video ? 'none' : rendering ? 'block' : 'none' }} />
              {video ? <video src={video} controls autoPlay loop playsInline /> : !rendering && <div className="ph">{job ? 'Working…' : 'Your walkthrough appears here'}</div>}
            </div>
          )}
          {tab === 'compare' && <div className="stills">{(job?.photos ?? files.map((f) => URL.createObjectURL(f))).map((u, i) => <img key={i} src={u} alt={`Original still ${i + 1}`} />)}</div>}
          {tab === '3d' && (
            <div className="vid">{job?.meshUrl ? (
              <Canvas camera={{ position: [9, 6, 11], fov: 45 }}><ambientLight intensity={1.2} /><directionalLight position={[5, 8, 5]} intensity={2} />
                <Bounds fit clip observe margin={1.3}><Room url={job.meshUrl} /></Bounds><OrbitControls makeDefault /></Canvas>
            ) : <div className="ph">3D proxy appears after generation</div>}</div>
          )}
        </div>
        {video && <p className="muted">{job?.videoUrl ? 'Clip from video provider.' : 'Sample cut rendered in your browser from the stills (mock provider: no cost, no keys).'} <a href={video} download={`hearth-${l.id}.webm`}>Download</a></p>}
      </section>
    </div>
  );
}
