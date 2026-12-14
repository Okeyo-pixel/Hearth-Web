import { listings } from '@/lib/data';

/** Generates a stylised office-interior placeholder still (SVG) so the demo works with no photo assets. ?n=0..2 */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id, n = Number(new URL(req.url).searchParams.get('n') ?? 0) % 3;
  const l = listings.find((x) => x.id === id); const seed = (id.charCodeAt(2) || 1) + n * 7;
  const hue = 200 + (seed % 5) * 8, fitted = l?.fitOut === 'Fitted';
  const desks = Array.from({ length: fitted ? 6 : 0 }, (_, i) => { const x = 180 + (i % 3) * 300 + (n * 40), y = 470 + Math.floor(i / 3) * 90;
    return `<rect x="${x}" y="${y}" width="200" height="14" fill="#6b5846"/><rect x="${x + 70}" y="${y - 70}" width="60" height="42" rx="3" fill="#1d2630"/><rect x="${x + 10}" y="${y + 14}" width="8" height="40" fill="#4a3d31"/><rect x="${x + 182}" y="${y + 14}" width="8" height="40" fill="#4a3d31"/>`; }).join('');
  const skyline = Array.from({ length: 9 }, (_, i) => `<rect x="${60 + i * 105}" y="${130 + ((seed * (i + 3)) % 90)}" width="70" height="${200}" fill="hsl(${hue},18%,${38 + (i % 3) * 6}%)"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,78%)"/><stop offset="1" stop-color="hsl(${hue},55%,92%)"/></linearGradient>
<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfc7bb"/><stop offset="1" stop-color="#9d9487"/></linearGradient></defs>
<rect width="1280" height="720" fill="#ece9e3"/>
<polygon points="0,0 1280,0 1050,150 230,150" fill="#f5f3ef"/>
<rect x="230" y="150" width="820" height="340" fill="url(#s)"/>${skyline}
<rect x="230" y="150" width="820" height="340" fill="none" stroke="#3b3f45" stroke-width="10"/>
${[0,1,2,3].map((i) => `<rect x="${230 + i * 205}" y="150" width="6" height="340" fill="#3b3f45"/>`).join('')}
<polygon points="0,0 230,150 230,490 0,720" fill="#dedad2"/><polygon points="1280,0 1050,150 1050,490 1280,720" fill="#d6d2c9"/>
<polygon points="0,720 230,490 1050,490 1280,720" fill="url(#f)"/>${desks}
<rect x="0" y="650" width="1280" height="70" fill="rgba(0,0,0,.0)"/>
<text x="640" y="690" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#6b6f75">SAMPLE STILL · ${esc(l?.suite ?? "Office")} · ${fitted ? 'Fitted' : 'Shell &amp; Core'} · view ${n + 1}</text></svg>`;
  return new Response(svg, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'no-cache' } });
}
