// Puts the pages of every band from round.json and wiki.json (both on the branch "round") into public/data/bands.json. It only adds.
//   node tools/pages.mjs round.json wiki.json
import { readFile, writeFile } from 'node:fs/promises';
import { artistKey } from '../src/lib/catalog.js';
const open = async (path) => JSON.parse(await readFile(path, 'utf8'));
const X = await open(process.argv[2]), wiki = process.argv[3] ? await open(process.argv[3]) : {}, bands = await open('public/data/bands.json'), { songs } = await open('public/data/songs.json');
// Another band with the same name, or nobody can say. The same ones as in covers.mjs.
const NOT = new Set(['cull', 'deathbrain', 'cuts', 'persica3', 'outoftouch']);
const SITES = { youtube: /(^|\.)youtube\.com$/, bandcamp: /(^|\.)bandcamp\.com$/, soundcloud: /(^|\.)soundcloud\.com$/, spotify: /^open\.spotify\.com$/, instagram: /(^|\.)instagram\.com$/, facebook: /(^|\.)facebook\.com$/, 'last.fm': /(^|\.)last\.fm$/, discogs: /(^|\.)discogs\.com$/ };
const siteOf = (url) => { try { const { hostname } = new URL(url); return Object.keys(SITES).find((s) => SITES[s].test(hostname)); } catch { return null; } };
const count = {}; let some = 0;
for (const by of new Set(songs.map((s) => artistKey(s.artist || '')))) {
  const id = X.band[by]; if (!id || NOT.has(by)) continue;
  const had = bands[by]?.pages || [], known = new Set(had.map(siteOf)), add = [];
  const put = (site, url) => { if (known.has(site)) return; known.add(site); add.push(url); count[site] = (count[site] || 0) + 1; };
  for (const [kind, link, ended] of X.pages[id] || []) {
    if (ended) continue;
    const url = link.replace(/^http:/, 'https:'), site = siteOf(url);
    if (site) put(site, url); else if (kind === 'official homepage') put('site', url);
  }
  if (wiki[id]) put('wikipedia', wiki[id]);
  if (!add.length) continue;
  some++; bands[by] = { ...bands[by], pages: [...had, ...add] };
}
await writeFile('public/data/bands.json', JSON.stringify(bands));
console.log('bands', some, count);
