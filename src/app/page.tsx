'use client';
import dynamic from 'next/dynamic';
import { useApp } from '@/lib/store';
import { TOD } from '@/components/tod';
import { ListingCard } from '@/components/ListingCard';
import { WalkthroughPanel } from '@/components/WalkthroughPanel';
import { attribution, disclaimer } from '@/lib/data';
import type { TimeOfDay } from '@/lib/types';

const Scene = dynamic(() => import('@/components/Scene').then((m) => m.Scene), { ssr: false });

export default function Page() {
  const { tod, setTod, panel } = useApp();
  return (
    <main>
      <Scene />
      <header className="bar">
        <div className="brand"><b>HEARTH</b><span>Nairobi CBD · office rentals</span></div>
        <div className="tods">
          {(Object.keys(TOD) as TimeOfDay[]).map((k) => <button key={k} className={tod === k ? 'on' : ''} onClick={() => setTod(k)}>{TOD[k].label}</button>)}
          <button onClick={() => (window as unknown as { hearthHome?: () => void }).hearthHome?.()}>⌂ Overview</button>
        </div>
      </header>
      <div className="hint">Click a labelled tower · drag to orbit · scroll to zoom · right-drag to pan</div>
      <ListingCard />
      {panel === 'walkthrough' && <WalkthroughPanel />}
      <footer className="foot"><span className="sample">SAMPLE DATA</span> {disclaimer.split('.')[1]?.trim()}. Map data {attribution}</footer>
    </main>
  );
}
