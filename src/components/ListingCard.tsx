'use client';
import { useApp } from '@/lib/store';
import { floorsOf, heroById, listingsFor } from '@/lib/data';
import { kes, sqm } from '@/lib/format';

export function ListingCard() {
  const { selected, floor, setFloor, select, setPanel } = useApp();
  if (!selected) return null;
  const b = heroById(selected), ls = listingsFor(selected);
  const l = ls.find((x) => x.floor === floor) ?? ls[0];
  return (
    <aside className="card">
      <button className="x" onClick={() => select(null)} aria-label="Close">×</button>
      <div className="eyebrow">{l.node} · <span className="sample">SAMPLE DATA</span></div>
      <h2>{b.name}</h2>
      <p className="muted">{l.address} · {floorsOf(b)} floors</p>
      <div className="units">{ls.map((x) => <button key={x.id} className={x.id === l.id ? 'on' : ''} onClick={() => setFloor(x.floor)}><b>Floor {x.floor}</b><span>{sqm(x.nla)} · {x.fitOut}</span><em>{kes(x.rentPerSqm)}/sqm</em></button>)}</div>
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
      <button className="cta" onClick={() => setPanel('walkthrough')}>▶ Open unit · floor plan · walkthrough</button>
    </aside>
  );
}
