'use client';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '@/lib/store';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Captures the current 3D view in Day and Night, then shows a draggable before/after divider (mouse or touch). */
export function DayNightCompare() {
  const [shots, setShots] = useState<{ day: string; night: string } | null>(null), [busy, setBusy] = useState(false), [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const run = async () => {
    const { hour, setHour } = useApp.getState(), cv = document.querySelector('main canvas') as HTMLCanvasElement; if (!cv) return;
    setBusy(true);
    setHour(12); await wait(3500); const day = cv.toDataURL('image/jpeg', 0.9);
    setHour(22); await wait(3500); const night = cv.toDataURL('image/jpeg', 0.9);
    setHour(hour); setShots({ day, night }); setBusy(false);
  };
  const move = (e: React.PointerEvent) => { if (e.buttons === 0 && e.pointerType === 'mouse') return; const r = box.current!.getBoundingClientRect(); setPos(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))); };
  return (<>
    <button className="pill dn" onClick={run} disabled={busy}>{busy ? 'Capturing…' : '◐ Day / night'}</button>
    {shots && createPortal(
      <div className="cmp" onClick={(e) => e.target === e.currentTarget && setShots(null)}>
        <div className="cmp-box" ref={box} onPointerDown={move} onPointerMove={move} style={{ touchAction: 'none' }}>
          <img src={shots.night} alt="Night" /><img src={shots.day} alt="Day" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
          <div className="cmp-bar" style={{ left: `${pos}%` }}><span>◀ ▶</span></div>
          <b className="cmp-l">Day</b><b className="cmp-r">Night</b>
        </div>
        <button className="x" onClick={() => setShots(null)} aria-label="Close">×</button>
      </div>, document.body)}
  </>);
}
