'use client';
import { Component, type ReactNode } from 'react';
import { heroes, listingsFor, nodeOf } from '@/lib/data';
import { kes } from '@/lib/format';

export function hasWebGL(): boolean {
  try { if (new URLSearchParams(location.search).has('nogl')) return false; const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

/** Static skyline + building list shown when WebGL is unavailable or the 3D scene crashes. */
export function Fallback({ reason }: { reason: string }) {
  const bars = [30, 55, 40, 80, 46, 120, 62, 36, 95, 50, 70, 140, 58, 44, 88, 34, 64, 52, 100, 42];
  return (
    <div className="fb">
      <svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8FA3C7" /><stop offset="1" stopColor="#F6C08A" /></linearGradient></defs>
        <rect width="400" height="160" fill="url(#fg)" />
        {bars.map((h, i) => <rect key={i} x={i * 20 + 2} y={160 - h} width={16} height={h} fill={i % 3 ? '#CFC8BB' : '#5E7C8C'} />)}
      </svg>
      <div className="glass fb-box">
        <h1>HEARTH</h1>
        <p className="tiny">The 3D view could not start ({reason}). Here are the offices instead.</p>
        <ul>{heroes.map((h) => { const l = listingsFor(h.id); return <li key={h.id}><span>{h.name} <small>{nodeOf(h.id)}</small></span><em>{l.length ? `from ${kes(Math.min(...l.map((x) => x.rentPerSqm)))}/sqm` : 'profile'}</em></li>; })}</ul>
        <p className="tiny">Sample data (indicative, not real listings) · Map data © OpenStreetMap contributors (ODbL)</p>
      </div>
    </div>
  );
}

export class SceneBoundary extends Component<{ children: ReactNode }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(e: Error) { return { err: e.message || 'error' }; }
  componentDidCatch(e: Error) { console.error('HEARTH scene crashed:', e); }
  render() { return this.state.err ? <Fallback reason={this.state.err.slice(0, 80)} /> : this.props.children; }
}
