'use client';
import { useApp } from '@/lib/store';
import { floorsOf, heroById, listingsFor } from '@/lib/data';
import { towerBySlug } from '@/data/towers';
import { SafeTowerImage } from './SafeTowerImage';
import { LeaseCalculator } from './LeaseCalculator';
import { kes, sqm } from '@/lib/format';

export function ListingCard() {
  const { selected, floor, setFloor, select, setPanel, units } = useApp();
  const rate = (perSqm: number) => (units === 'sqm' ? `${kes(Math.round(perSqm))} KES/sqm/mo` : `${Math.round(perSqm / 10.7639)} KES/sqft/mo`);
  if (!selected) return null;
  const b = heroById(selected), ls = listingsFor(selected), t = towerBySlug(selected);
  const l = ls.find((x) => x.floor === floor) ?? ls[0];
  if (!l) return (
    <aside className="card">
      <button className="x" onClick={() => select(null)} aria-label="Close">×</button>
      <SafeTowerImage slug={b.id} alt={b.name} name={b.name} />
      <div className="eyebrow">{t?.district ?? 'CBD'} · profile only</div>
      <h2>{b.name}</h2>
      <p className="muted">{t?.address} · {t?.floors ?? floorsOf(b)} floors · {t?.heightM ?? Math.round(b.h)} m</p>
      <p>{t?.profile ?? 'No units on the open market.'}</p>
      <p className="muted">No units to let. Building height from OpenStreetMap.</p>
    </aside>
  );
  const cheapest = ls.length > 1 && l.unit ? ls.reduce((a, x) => ((x.unit?.allInSqFt ?? 1e9) < (a.unit?.allInSqFt ?? 1e9) ? x : a)).id : null;
  return (
    <aside className="card">
      <button className="x" onClick={() => select(null)} aria-label="Close">×</button>
      <SafeTowerImage slug={b.id} alt={b.name} name={b.name} />
      <div className="eyebrow">{l.node} · <span className="sample">SAMPLE DATA</span></div>
      <h2>{b.name}</h2>
      <p className="muted">{l.address} · {floorsOf(b)} floors</p>
      <div className="units">{ls.map((x) => <button key={x.id} className={x.id === l.id ? 'on' : ''} onClick={() => setFloor(x.floor)}><b>Floor {x.floor}</b><span>{sqm(x.nla)} · {x.fitOut}</span><em>{x.unit ? rate(x.unit.allInSqFt * 10.7639) : rate(x.rentPerSqm)}</em>{x.id === cheapest && <i className="best">Lowest all-in rate in this building (sample)</i>}</button>)}</div>
      <p className="suite">{l.suite}</p>
      <dl>
        <div><dt>Net lettable area</dt><dd>{sqm(l.nla)}</dd></div>
        <div><dt>Fit-out</dt><dd>{l.fitOut}</dd></div>
        <div><dt>Asking rent</dt><dd>{kes(l.rentPerSqm)}<small>/sqm/mo</small></dd></div>
        <div><dt>Total / month</dt><dd>{kes(l.rentPerSqm * l.nla)}</dd></div>
        <div><dt>Service charge</dt><dd>{kes(l.serviceChargePerSqm)}<small>/sqm/mo</small></dd></div>
        <div><dt>Parking</dt><dd>{l.parking}</dd></div>
      </dl>
      <ul className="chips">{l.amenities.map((a) => <li key={a}>{a}</li>)}</ul>
      {l.unit && <LeaseCalculator key={l.id} u={l.unit} units={units} />}
      {l.unit && (
        <div className="srcfoot"><b>Market source &amp; 3D twin</b>
          {l.unit.provenance === 'sample' ? <p>Sample data: no live source yet. Figures are placeholders, not an advertised price.</p>
            : <p>Source: {l.unit.sourceUrl ? <a href={l.unit.sourceUrl} target="_blank" rel="noopener noreferrer">{l.unit.source}</a> : l.unit.source}{l.unit.comparisonMeta && ` · compared ${l.unit.comparisonMeta.establishedSourcesCompared.length} sources, saves ${kes(l.unit.comparisonMeta.monthlySavingsKES)}/mo`}</p>}
          <span className="chip2">3D digital twin preview · feed-ready (no feed connected)</span></div>
      )}
      <button className="cta" onClick={() => setPanel('walkthrough')}>▶ Open unit · floor plan · walkthrough</button>
    </aside>
  );
}
