// The Wikipedia page (in English) of every band that MusicBrainz links to Wikidata. Goes on after tools/round.mjs, into wiki.json.
import { readFile, writeFile } from 'node:fs/promises';
const X = JSON.parse(await readFile('round.json', 'utf8')), of = {}, out = {};
for (const id of Object.values(X.band)) for (const [, url, ended] of X.pages[id] || []) { const q = /wikidata\.org\/wiki\/(Q\d+)/.exec(url)?.[1]; if (q && !ended) of[q] = id; }
const all = Object.keys(of); console.log('on wikidata', all.length);
for (let i = 0; i < all.length; i += 50) {
  const r = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=sitelinks/urls&sitefilter=enwiki&ids=${all.slice(i, i + 50).join('|')}`, { headers: { 'User-Agent': 'shoegaze.io/1.0 ( https://shoegaze.io )' } });
  if (!r.ok) throw new Error(r.status);
  for (const [q, x] of Object.entries((await r.json()).entities || {})) if (x.sitelinks?.enwiki?.url) out[of[q]] = x.sitelinks.enwiki.url;
  await new Promise((go) => setTimeout(go, 500));
}
await writeFile('wiki.json', JSON.stringify(out, null, 0)); console.log('on wikipedia', Object.keys(out).length);
// 
