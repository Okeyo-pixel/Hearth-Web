import type { Listing } from '@/lib/types';
import { rng } from '@/lib/data';

/** Simple generated plan from net lettable area. SAMPLE: illustrative layout only, not a surveyed plan. */
export function FloorPlan({ l }: { l: Listing }) {
  const r = rng(l.id.charCodeAt(1) * 31 + l.id.charCodeAt(2) + l.floor), ratio = 1.5 + r() * 0.5;
  const H = Math.sqrt(l.nla / ratio), W = H * ratio, S = 560 / W, pad = 24, w = W * S, h = H * S;
  const fitted = l.fitOut === 'Fitted', core = { w: Math.min(w * 0.2, 7 * S), h: Math.min(h * 0.38, 7 * S) };
  const rooms = fitted ? Math.max(2, Math.round(l.nla / 110)) : 0, rw = (w - 2 * 12) / Math.max(rooms, 1);
  return (
    <figure className="plan">
      <svg viewBox={`0 0 ${w + pad * 2} ${h + pad * 2 + 34}`} role="img" aria-label={`Sample floor plan, ${l.nla} sqm`}>
        <rect x={pad} y={pad} width={w} height={h} fill="#f4f1ea" stroke="#2b2f36" strokeWidth="4" />
        <rect x={pad + w / 2 - core.w / 2} y={pad + h / 2 - core.h / 2} width={core.w} height={core.h} fill="#c9c3b6" stroke="#2b2f36" strokeWidth="2" />
        <text x={pad + w / 2} y={pad + h / 2 + 4} textAnchor="middle" fontSize="12" fill="#2b2f36">Core · lifts · WC</text>
        {Array.from({ length: rooms }, (_, i) => (
          <g key={i}><rect x={pad + 12 + i * rw} y={pad + 12} width={rw - 6} height={h * 0.26} fill="#dfe8ee" stroke="#2b2f36" strokeWidth="1.5" />
            <text x={pad + 12 + i * rw + (rw - 6) / 2} y={pad + 12 + h * 0.13 + 4} textAnchor="middle" fontSize="11" fill="#2b2f36">{i === 0 ? 'Boardroom' : `Room ${i}`}</text></g>
        ))}
        <text x={pad + 16} y={pad + h - 14} fontSize="12" fill="#5a606a">{fitted ? 'Open-plan workspace' : 'Open shell (unfitted)'}</text>
        <rect x={pad + w - 70} y={pad + h - 6} width="56" height="12" fill="#ffb347" /><text x={pad + w - 42} y={pad + h + 24} textAnchor="middle" fontSize="11" fill="#9aa4b2">Entrance</text>
        <text x={pad} y={pad + h + 24} fontSize="12" fill="#9aa4b2">{Math.round(W)} m × {Math.round(H)} m · {l.nla} sqm NLA</text>
      </svg>
      <figcaption><span className="sample">SAMPLE PLAN</span> Illustrative layout generated from the area.</figcaption>
    </figure>
  );
}
