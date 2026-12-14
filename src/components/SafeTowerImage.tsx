'use client';
import { useState } from 'react';

/** Local images only (/public/images/towers/<slug>/...). Never hotlinks third-party photos. Shows a clean placeholder if missing. */
export function SafeTowerImage({ slug, file = 'hero.jpg', alt, name }: { slug: string; file?: string; alt: string; name: string }) {
  const [bad, setBad] = useState(false);
  return bad ? (
    <div className="tower-ph" role="img" aria-label={alt}><span>{name}</span><small>Photo placeholder · add /images/towers/{slug}/{file}</small></div>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="tower-img" src={`/images/towers/${slug}/${file}`} alt={alt} onError={() => setBad(true)} />
  );
}
