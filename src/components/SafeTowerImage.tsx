'use client';
import { useState } from 'react';
import credits from '@/data/photo-credits.json';

type Credit = { title: string; author: string; license: string; licenseUrl: string | null; source: string };
const C = credits as Record<string, Credit>;

/** Local images only (/public/images/towers/<slug>/...). Never hotlinks third-party photos. Shows a quiet placeholder if missing; credit line under real photos. */
export function SafeTowerImage({ slug, file = 'hero.jpg', alt, name }: { slug: string; file?: string; alt: string; name: string }) {
  const [bad, setBad] = useState(false), c = C[slug];
  if (bad || !c) return <div className="tower-ph" role="img" aria-label={alt}><span>{name}</span><small>Photo coming soon</small></div>;
  return (
    <figure className="tower-fig">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="tower-img" src={`/images/towers/${slug}/${file}`} alt={alt} onError={() => setBad(true)} />
      <figcaption>Photo: {c.author} · <a href={c.licenseUrl ?? c.source} target="_blank" rel="noreferrer">{c.license}</a> · <a href={c.source} target="_blank" rel="noreferrer">Wikimedia Commons</a></figcaption>
    </figure>
  );
}
