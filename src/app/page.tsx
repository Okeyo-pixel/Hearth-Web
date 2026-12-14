'use client';
import dynamic from 'next/dynamic';
import { useApp } from '@/lib/store';
import { TOD } from '@/components/tod';
import { ListingCard } from '@/components/ListingCard';
import { DayNightCompare } from '@/components/DayNightCompare';
import { UnitView } from '@/components/UnitView';
import { attribution, disclaimer, heroes, listingsFor, nodeOf } from '@/lib/data';
import { focusBuilding } from '@/lib/focus';
import type { TimeOfDay } from '@/lib/types';

const Scene = dynamic(() => import('@/components/Scene').then((m) => m.Scene), { ssr: false });

export default function Page() {
  const { tod, setTod, panel, selected } = useApp();
  return (
    <main>
      <Scene />
      <header className="bar">
        <div className="brand"><b>HEARTH</b><span>Nairobi CBD · office rentals</span></div>
        <div className="tods">
          {(Object.keys(TOD) as TimeOfDay[]).map((k) => <button key={k} className={tod === k ? 'on' : ''} onClick={() => setTod(k)}>{TOD[k].label}</button>)}
          <DayNightCompare />
          <button onClick={() => (window as unknown as { hearthHome?: () => void }).hearthHome?.()}>⌂ Overview</button>
        </div>
      </header>
      <nav className={`list ${selected ? 'has-sel' : ''}`}><h3>Offices to let <span className="sample">SAMPLE</span></h3>
        {(['CBD', 'Upper Hill'] as const).map((n) => <div key={n}><h4>{n}</h4>{heroes.filter((h) => nodeOf(h.id) === n).map((h) => <button key={h.id} className={selected === h.id ? 'on' : ''} onClick={() => focusBuilding(h.id)}>{h.name}<small>{listingsFor(h.id).length || 'profile'}</small></button>)}</div>)}
      </nav>
      <div className="hint">Click a labelled tower · drag to orbit · scroll to zoom · right-drag to pan</div>
      <ListingCard />
      {panel === 'walkthrough' && <UnitView />}
      <footer className="foot"><span className="sample">SAMPLE DATA</span> {disclaimer.split('.')[1]?.trim()}. Map data {attribution}</footer>
    </main>
  );
}
