// Finds openly licensed Wikimedia Commons photos (CC0 / CC BY / CC BY-SA / public domain only) and records credits.
import fs from 'node:fs';
const Q = { kicc: 'KICC Nairobi', 'times-tower': 'Times Tower Nairobi', 'teleposta-towers': 'Teleposta Towers', 'britam-tower': 'Britam Tower', 'uap-tower': 'Old Mutual Tower Nairobi', 'icea-building': 'ICEA Lion Centre Nairobi' };
const OK = /^(CC0|CC BY(-SA)?( [0-9.]+)?|Public domain|PD)/i;
const strip = (h = '') => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const credits = fs.existsSync('src/data/photo-credits.json') ? JSON.parse(fs.readFileSync('src/data/photo-credits.json', 'utf8')) : {};
for (const [slug, q] of Object.entries(Q)) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(q)}&gsrlimit=12&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=1280`;
  let r = {}; for (let k = 0; k < 6; k++) { r = await (await fetch(u, { headers: { 'user-agent': 'hearth-web-dev/0.1' } })).json(); if (!r.error) break; await new Promise((z) => setTimeout(z, 10000)); }
  await new Promise((z) => setTimeout(z, 4000));
  const c = Object.values(r.query?.pages ?? {}).map((p) => ({ t: p.title, i: p.imageinfo?.[0] })).filter((x) => x.i?.mime === 'image/jpeg' && x.i.width >= 1200 && x.i.extmetadata && OK.test(x.i.extmetadata.LicenseShortName?.value ?? '')  )
    .filter((x) => !/night|interior|map|plan|logo/i.test(x.t));
  const keyword = q.split(' ')[0].toLowerCase(), best = c.find((x) => x.t.toLowerCase().includes(keyword)) ?? null;
  if (!best) console.log('  candidates:', Object.values(r.query?.pages ?? {}).map((p) => p.title).slice(0, 5).join(' ; '));
  if (!best) { console.log(slug, ': no suitable open photo found'); continue; }
  const m = best.i.extmetadata, dir = `public/images/towers/${slug}`; fs.mkdirSync(dir, { recursive: true });
  const buf = Buffer.from(await (await fetch(best.i.thumburl, { headers: { 'user-agent': 'hearth-web-dev/0.1' } })).arrayBuffer());
  fs.writeFileSync(`${dir}/hero.jpg`, buf);
  credits[slug] = { title: best.t, author: strip(m.Artist?.value), license: m.LicenseShortName?.value, licenseUrl: m.LicenseUrl?.value ?? null, source: best.i.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(best.t.replace(/ /g, '_'))}` };
  console.log(slug, '<-', best.t, '|', credits[slug].license, '|', credits[slug].author.slice(0, 40), '|', (buf.length / 1024) | 0, 'KB');
}
fs.writeFileSync('src/data/photo-credits.json', JSON.stringify(credits, null, 1));
