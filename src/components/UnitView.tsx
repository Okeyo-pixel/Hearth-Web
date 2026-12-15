'use client';
import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, Bounds } from '@react-three/drei';
import { useApp } from '@/lib/store';
import { heroById, listings } from '@/lib/data';
import { kenBurnsDrawer, loadImages, renderCut } from '@/lib/kenburns';
import { kes, sqm } from '@/lib/format';
import type { Job } from '@/lib/types';
import { FloorPlan } from './FloorPlan';
import { Guard } from './Fallback';

/** Rasterise the placeholder SVG stills to PNG Files so the sample flow uses the same upload path as real photos. */
async function sampleStills(listingId: string): Promise<File[]> {
  return Promise.all([0, 1, 2].map(async (n) => {
    const img = new Image(); img.src = `/api/placeholder/${listingId}?n=${n}&v=2`; await img.decode();
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.getContext('2d')!.drawImage(img, 0, 0);
    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
    return new File([blob], `sample-${n + 1}.png`, { type: 'image/png' });
  }));
}
function Room({ url }: { url: string }) { const { scene } = useGLTF(url); return <primitive object={scene} />; }

export function UnitView() {
  const { selected, floor, setPanel } = useApp();
  const l = listings.find((x) => x.buildingId === selected && x.floor === floor) ?? listings.find((x) => x.buildingId === selected)!;
  const b = heroById(l.buildingId);
  const [files, setFiles] = useState<File[]>([]), [job, setJob] = useState<Job | null>(null), [err, setErr] = useState('');
  const [video, setVideo] = useState<string | null>(null), [pct, setPct] = useState(0), [status, setStatus] = useState('');
  const [mode, setMode] = useState<'parallax' | 'pan'>('parallax'), [tab, setTab] = useState<'video' | 'compare' | '3d'>('video');
  const [zoom, setZoom] = useState<string | null>(null), [usedMode, setUsedMode] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null), started = useRef<string | null>(null);
  const gallery = job?.photos ?? [0, 1, 2].map((n) => `/api/placeholder/${l.id}?n=${n}&v=2`);
  const working = (!!job && job.stage !== 'done' && job.stage !== 'error') || (!!job && !video && !err);

  const start = async (fs: File[]) => {
    setErr(''); setVideo(null); setPct(0); setStatus('');
    const fd = new FormData(); fd.set('listingId', l.id); fs.forEach((f) => fd.append('photos', f));
    const r = await fetch('/api/jobs', { method: 'POST', body: fd }), j = await r.json();
    if (!r.ok) return setErr(j.error ?? 'Upload failed');
    started.current = null; setJob(j); setFiles(fs);
  };
  useEffect(() => { // poll
    if (!job || job.stage === 'done' || job.stage === 'error') return;
    const t = setInterval(async () => { const r = await fetch(`/api/jobs/${job.id}`); if (r.ok) setJob(await r.json()); }, 600);
    return () => clearInterval(t);
  }, [job]);
  useEffect(() => { // finish: provider clip, else render in browser (depth parallax -> fallback pan/zoom)
    if (job?.stage !== 'done' || video || started.current === job.id) return;
    started.current = job.id;
    if (job.videoUrl) { setVideo(job.videoUrl); setUsedMode('provider'); return; }
    const base = { plan: job.cameraPlan, title: `${b.name} · Floor ${l.floor}`, sub: `${sqm(l.nla)} · ${l.fitOut} · ${kes(l.rentPerSqm)}/sqm (sample)`, canvas: canvas.current!, onProgress: setPct };
    (async () => {
      const imgs = await loadImages(job.photos);
      let dispose = () => {};
      try {
        if (mode === 'parallax') {
          const { loadDepth, parallaxDrawer } = await import('@/lib/parallax');
          const p = parallaxDrawer(imgs, await loadDepth(job.photos, setStatus)); dispose = p.dispose;
          setStatus('Rendering parallax cut…'); setUsedMode('2.5D depth parallax');
          setVideo(await renderCut({ ...base, draw: p.draw }));
        } else throw new Error('pan');
      } catch (e) {
        if (String(e) !== 'Error: pan') setStatus(`Depth unavailable (${String(e).slice(0, 80)}) — using pan/zoom`);
        setUsedMode('pan/zoom'); setVideo(await renderCut({ ...base, draw: kenBurnsDrawer(imgs) }));
      } finally { dispose(); setPct(1); }
    })().catch((e) => setErr(String(e)));
  }, [job, video, mode, b.name, l]);

  const rendering = job?.stage === 'done' && !video;
  return (
    <div className="unit">
      <header className="unit-bar">
        <button onClick={() => setPanel('none')}>← Back to 3D city</button>
        <div><div className="eyebrow">{l.node} · <span className="sample">SAMPLE DATA</span></div><h2>{b.name} — Floor {l.floor}</h2></div>
      </header>
      <div className="unit-grid">
        <section>
          {!job && (
            <div className="drop">
              <p>Upload 1–12 photos of this space (JPG/PNG/WebP) or use sample stills. Free, runs on your PC.</p>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
              <div className="row">
                <select value={mode} onChange={(e) => setMode(e.target.value as 'parallax' | 'pan')} aria-label="Video style"><option value="parallax">2.5D depth parallax (free AI, in browser)</option><option value="pan">Simple pan / zoom</option></select>
                <button className="cta" disabled={!files.length} onClick={() => start(files)}>Generate from {files.length} photo{files.length === 1 ? '' : 's'}</button>
                <button onClick={async () => start(await sampleStills(l.id))}>Use sample stills</button>
              </div>
            </div>
          )}
          {err && <p className="err">{err}</p>}
          {working && !video && <div className="prog"><div style={{ width: `${rendering ? 90 + pct * 10 : job!.progress}%` }} /><span>{status || (rendering ? `Rendering… ${Math.round(pct * 100)}%` : job!.message)}</span></div>}
          <div className="tabs">{(['video', 'compare', '3d'] as const).map((t) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t === 'video' ? 'Walkthrough' : t === 'compare' ? 'Stills vs video' : '3D proxy'}</button>)}</div>
          <div className={`stage ${tab}`}>
            {tab !== '3d' && (
              <div className="vid">
                <canvas ref={canvas} style={{ display: rendering ? 'block' : 'none' }} />
                {video ? <video src={video} controls autoPlay loop playsInline /> : !rendering && <div className="ph">{job ? 'Working…' : 'Your walkthrough appears here'}</div>}
              </div>
            )}
            {tab === 'compare' && <div className="stills">{(job?.originalPhotos ?? gallery).map((u, i) => <img key={i} src={u} alt={`Original still ${i + 1}`} />)}</div>}
            {tab === '3d' && <div className="vid">{job?.meshUrl ? (
              <Guard fallback={() => <div className="ph">The 3D proxy needs WebGL, which is not available here.</div>}><Canvas camera={{ position: [9, 6, 11], fov: 45 }}><ambientLight intensity={1.2} /><directionalLight position={[5, 8, 5]} intensity={2} />
                <Bounds fit clip observe margin={1.3}><Room url={job.meshUrl} /></Bounds><OrbitControls makeDefault /></Canvas></Guard>
            ) : <div className="ph">3D proxy appears after generation</div>}</div>}
          </div>
          {video && <p className="muted">Style: {usedMode}. Check the clip against the original photos and discard artifacts. <a href={video} download={`hearth-${l.id}.webm`}>Download</a></p>}
          <h3>Photos <small className="muted">tap to enlarge</small></h3>
          <div className="gallery">{gallery.map((u, i) => <button key={i} onClick={() => setZoom(u)}><img src={u} alt={`Photo ${i + 1}`} /></button>)}</div>
        </section>
        <aside>
          <FloorPlan l={l} />
          <dl>
            <div><dt>Net lettable area</dt><dd>{sqm(l.nla)}</dd></div><div><dt>Fit-out</dt><dd>{l.fitOut}</dd></div>
            <div><dt>Rent (indicative)</dt><dd>{kes(l.rentPerSqm)}<small>/sqm/mo</small></dd></div><div><dt>Total / month</dt><dd>{kes(l.rentPerSqm * l.nla)}</dd></div>
          </dl>
          <ul className="chips">{l.amenities.map((a) => <li key={a}>{a}</li>)}</ul>
        </aside>
      </div>
      {zoom && <div className="lightbox" onClick={() => setZoom(null)}><img src={zoom} alt="Enlarged photo" /></div>}
    </div>
  );
}
