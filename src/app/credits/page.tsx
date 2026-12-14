import credits from '@/data/photo-credits.json';
import { heroes } from '@/lib/data';

export const metadata = { title: 'Credits — HEARTH' };
export default function Credits() {
  const C = credits as Record<string, { title: string; author: string; license: string; licenseUrl: string | null; source: string }>;
  return (
    <main style={{ position: 'static', inset: 'auto', overflow: 'auto', height: '100vh', padding: '40px 6vw', background: '#F4F1EA', color: '#111418' }}>
      <h1 style={{ fontFamily: 'var(--f-display)', letterSpacing: '.2em' }}>HEARTH · Credits</h1>
      <p>Photos are from Wikimedia Commons under the licences shown. Map data © OpenStreetMap contributors (ODbL). HDR skies: Poly Haven (CC0). Rents and unit details are sample data.</p>
      <ul>{Object.entries(C).map(([slug, c]) => <li key={slug} style={{ margin: '10px 0' }}><b>{heroes.find((h) => h.id === slug)?.name ?? slug}</b>: “{c.title.replace('File:', '')}” by {c.author}, <a href={c.licenseUrl ?? c.source}>{c.license}</a>, <a href={c.source}>source</a></li>)}</ul>
      <p><a href="/">← Back to the map</a></p>
    </main>
  );
}
