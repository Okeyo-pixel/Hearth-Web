'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useApp } from '@/lib/store';
import { clock, HOUR_MAX, HOUR_MIN, PICKS, phaseLabel } from '@/components/tod';
import { ListingCard } from '@/components/ListingCard';
import { DayNightCompare } from '@/components/DayNightCompare';
import { UnitView } from '@/components/UnitView';
import { attribution, disclaimer, heroById, heroes, listingsFor, nodeOf } from '@/lib/data';
import { focusBuilding } from '@/lib/focus';
import { kes } from '@/lib/format';
import { Fallback, hasWebGL, SceneBoundary } from '@/components/Fallback';

const Scene = dynamic(() => import('@/components/Scene').then((m) => m.Scene), { ssr: false });
type W = { hearthHome?: () => void; hearthZoom?: (d: number) => void };
const win = () => window as unknown as W;

export default function Page() {
  const { hour, setHour, panel, selected, select, quality, setQuality, units, setUnits, tiles, setTiles } = useApp();
  useEffect(() => { fetch('/api/tiles-config').then((r) => r.json()).then((c) => c.enabled && setTiles({ available: true, token: c.token, assetId: c.assetId, on: localStorage.getItem('hearth-view') !== 'studio' })).catch(() => {}); }, [setTiles]);
  const [gl, setGl] = useState<boolean | null>(null);
  useEffect(() => setGl(hasWebGL()), []);
  const [sheet, setSheet] = useState(false), [gear, setGear] = useState(false);
  const fs = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.(); };
  const sel = selected ? heroById(selected) : null;
  if (gl === false) return (
    <main>
      <Fallback reason="WebGL is not available in this browser" />
      <ListingCard />
      {panel === 'walkthrough' && <UnitView />}
    </main>
  );
  return (
    <main>
      {gl && <SceneBoundary><Scene /></SceneBoundary>}
      <div className="wordmark"><b>HEARTH</b><span>Nairobi CBD · offices</span></div>
      <div className="pills">
        <button className="pill" onClick={() => { select(null); win().hearthHome?.(); }}>Skyline</button>
        {tiles.available && <div className="pill viewpill" role="group" aria-label="3D view">{([['Studio 3D', false], ['Google 3D', true]] as const).map(([t, v]) => <button key={t} className={tiles.on === v ? 'on' : ''} aria-pressed={tiles.on === v} onClick={() => { setTiles({ on: v, error: undefined }); try { localStorage.setItem('hearth-view', v ? 'google' : 'studio'); } catch {} }}>{t}</button>)}</div>}
        <button className={`pill ${sheet ? 'on' : ''}`} onClick={() => { setSheet(!sheet); setGear(false); }}>Explore</button>
        <DayNightCompare />
        <button className={`pill ${gear ? 'on' : ''}`} aria-label="Settings" onClick={() => { setGear(!gear); setSheet(false); }}>⚙</button>
        <button className="pill" aria-label="Fullscreen" onClick={fs}>⛶</button>
      </div>
      {tiles.error && <div className="glass tilesnote" role="status"><span>Google 3D could not start ({tiles.error}). Showing Studio 3D instead.</span><button type="button" aria-label="Dismiss" onClick={() => setTiles({ error: undefined })}>×</button></div>}
      {gear && <div className="glass pop"><h4>Settings</h4>
        <div className="row"><span>Quality</span><div className="seg">{(['low', 'high'] as const).map((q) => <button key={q} className={quality === q ? 'on' : ''} onClick={() => setQuality(q)}>{q === 'low' ? 'Fast' : 'Rich'}</button>)}</div></div>
        <div className="row" style={{ marginTop: 10 }}><span>Units</span><div className="seg">{(['sqm', 'sqft'] as const).map((u) => <button key={u} className={units === u ? 'on' : ''} onClick={() => setUnits(u)}>{u === 'sqm' ? 'per sqm' : 'per sqft'}</button>)}</div></div>
        <p className="tiny">{disclaimer.split('.')[1]?.trim()}.</p></div>}
      {sheet && <nav className="glass sheet"><h4>Explore offices</h4>
        {(['CBD', 'Upper Hill'] as const).map((n) => <div key={n}><h5>{n}</h5>{heroes.filter((h) => nodeOf(h.id) === n).map((h) => { const l = listingsFor(h.id); return <button key={h.id} className={`orow ${selected === h.id ? 'on' : ''}`} onClick={() => { focusBuilding(h.id); setSheet(false); }}><span>{h.name}</span><em>{l.length ? `from ${kes(Math.min(...l.map((x) => x.rentPerSqm)))}/sqm` : 'profile'}</em></button>; })}</div>)}
      </nav>}
      {sel && panel !== 'walkthrough' && <h1 className="bigname">{sel.name}</h1>}
      <ListingCard />
      {panel === 'walkthrough' && <UnitView />}
      <div className="glass capsule">
        <select className="tpick" aria-label="Time of day" value={PICKS.find((p) => Math.abs(p.h - hour) < 0.3)?.h ?? ''} onChange={(e) => setHour(+e.target.value)}>
          {!PICKS.some((p) => Math.abs(p.h - hour) < 0.3) && <option value="">Custom</option>}
          {PICKS.map((p) => <option key={p.h} value={p.h}>{p.label}</option>)}
        </select>
        <span className="clk"><b>{clock(hour)}</b><small>{phaseLabel(hour)}</small></span>
        <input type="range" min={HOUR_MIN} max={HOUR_MAX} step={0.05} value={hour} onChange={(e) => setHour(+e.target.value)} aria-label="Time of day" />
      </div>
      {!selected && <div className="glass zoomcap"><button aria-label="Zoom in" onClick={() => win().hearthZoom?.(120)}>+</button><button aria-label="Zoom out" onClick={() => win().hearthZoom?.(-120)}>−</button></div>}
      <div className="hint">Drag to orbit · scroll to zoom · right-drag to pan</div>
      <footer className="foot">Sample data (indicative, not real listings) · Map data {attribution}{tiles.on ? ' · Imagery © Google' : ''} · <a href="/credits">Photo credits</a></footer>
    </main>
  );
}
