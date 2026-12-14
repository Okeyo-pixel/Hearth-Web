// Usage: node scripts/fetch-photo-by-title.mjs <slug> "File:Title.jpg"  (accepts CC0 / CC BY / CC BY-SA / PD only)
import fs from 'node:fs';
const [slug, title] = process.argv.slice(2), UA = { 'user-agent': 'hearth-web-dev/0.1' };
const r = await (await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=1280`, { headers: UA })).json();
const i = Object.values(r.query.pages)[0].imageinfo?.[0], m = i?.extmetadata;
if (!i || !/^(CC0|CC BY(-SA)?( [0-9.]+)?|Public domain|PD)/i.test(m.LicenseShortName?.value ?? '')) { console.log('rejected: licence', m?.LicenseShortName?.value); process.exit(1); }
const dir = `public/images/towers/${slug}`; fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}/hero.jpg`, Buffer.from(await (await fetch(i.thumburl, { headers: UA })).arrayBuffer()));
const f = 'src/data/photo-credits.json', c = JSON.parse(fs.readFileSync(f, 'utf8'));
c[slug] = { title, author: (m.Artist?.value ?? '').replace(/<[^>]+>/g, '').trim(), license: m.LicenseShortName.value, licenseUrl: m.LicenseUrl?.value ?? null, source: i.descriptionurl };
fs.writeFileSync(f, JSON.stringify(c, null, 1)); console.log('saved', slug, c[slug].license, c[slug].author);
