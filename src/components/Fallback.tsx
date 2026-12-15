'use client';
import { Component, type ReactNode } from 'react';
import { heroes, listingsFor, nodeOf } from '@/lib/data';
import { kes } from '@/lib/format';
import { useApp } from '@/lib/store';

/**
 * Cheap pre-flight: can this browser make a WebGL context at all? Either webgl2 or webgl passes, so we never block on webgl2 alone
 * (note: three r170 itself only asks for webgl2; if that fails the scene's own error boundary reports the real error).
 * No powerPreference here (on dual-GPU Windows laptops 'high-performance' can make Chrome refuse the context), and every probe
 * context is released with WEBGL_lose_context so it does not count against Chrome's active-context limit before react-three-fiber mounts.
 */
export function hasWebGL(): boolean {
  try {
    if (new URLSearchParams(location.search).has('nogl')) return false;
    for (const type of ['webgl2', 'webgl'] as const) {
      const c = document.createElement('canvas'), g = c.getContext(type) as WebGLRenderingContext | WebGL2RenderingContext | null;
      if (!g) continue;
      g.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    }
    return false;
  } catch { return false; }
}

/** Static skyline + building list shown when WebGL is unavailable or the 3D scene crashes. Rows open the same unit-rates / specs drawer as the 3D hotspots. */
export function Fallback({ reason }: { reason: string }) {
  const bars = [30, 55, 40, 80, 46, 120, 62, 36, 95, 50, 70, 140, 58, 44, 88, 34, 64, 52, 100, 42];
  const select = useApp((s) => s.select), selected = useApp((s) => s.selected);
  return (
    <div className="fb">
      <svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8FA3C7" /><stop offset="1" stopColor="#F6C08A" /></linearGradient></defs>
        <rect width="400" height="160" fill="url(#fg)" />
        {bars.map((h, i) => <rect key={i} x={i * 20 + 2} y={160 - h} width={16} height={h} fill={i % 3 ? '#CFC8BB' : '#5E7C8C'} />)}
      </svg>
      <div className="glass fb-box">
        <h1>HEARTH</h1>
        <p className="tiny">The 3D view could not start ({reason}). Here are the offices instead: tap one for its rates, specs and floor plan.</p>
        <ul>{heroes.map((h) => { const l = listingsFor(h.id); return (
          <li key={h.id}>
            <button type="button" className={`fbrow ${selected === h.id ? 'on' : ''}`} aria-pressed={selected === h.id} onClick={() => select(h.id, l[0]?.floor ?? null)}>
              <span>{h.name} <small>{nodeOf(h.id)}</small></span><em>{l.length ? `from ${kes(Math.min(...l.map((x) => x.rentPerSqm)))}/sqm` : 'profile'}</em>
            </button>
          </li>); })}</ul>
        <p className="tiny">Sample data (indicative, not real listings) · Map data © OpenStreetMap contributors (ODbL)</p>
      </div>
    </div>
  );
}

/** Minimal error boundary: renders `fallback(message)` after a render/effect error and reports it once via `onError`. */
export class Guard extends Component<{ children: ReactNode; fallback: (msg: string) => ReactNode; onError?: (msg: string) => void }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { err: (e instanceof Error ? e.message : String(e)) || 'error' }; }
  componentDidCatch(e: unknown) { console.error('HEARTH guard caught:', e); this.props.onError?.((e instanceof Error ? e.message : String(e)).slice(0, 120)); }
  render() { return this.state.err ? this.props.fallback(this.state.err) : this.props.children; }
}

export function SceneBoundary({ children }: { children: ReactNode }) {
  return <Guard fallback={(m) => <Fallback reason={m.slice(0, 80)} />}>{children}</Guard>;
}
