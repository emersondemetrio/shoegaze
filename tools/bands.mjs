// Turns the export of tools/bands.js into public/data/bands.json. Only bands that were found by one of our songs go in.
// The ones found by name alone go to a list for Emerson to look at: node tools/bands.mjs EXPORT.json [GUESSES.json]
import { readFile, writeFile } from 'node:fs/promises';
import { load, save } from './lib.mjs';
import { SAME } from '../src/lib/catalog.js';

const { found, cand, info, urls, records = {}, people = {} } = JSON.parse(await readFile(process.argv[2], 'utf8'));
for (const [old, key] of Object.entries(SAME)) if (found[old]) { const all = found[key] ??= {}; for (const [id, n] of Object.entries(found[old])) all[id] = (all[id] || 0) + n; delete found[old]; }
const bands = await load('bands');
const GOOD = /^(official homepage|bandcamp|soundcloud|youtube|youtube music|free streaming|streaming|social network|last\.fm|discogs|purchase for download)$/;
const HOST = /(^|\.)(youtube\.com|bandcamp\.com|soundcloud\.com|open\.spotify\.com|instagram\.com|facebook\.com|last\.fm|discogs\.com)$/;
const pages = (id) => {
  const by = new Map();
  for (const [type, url, over] of urls[id] || []) {
    if (over || !GOOD.test(type) || !/^https?:/.test(url)) continue;
    const host = new URL(url).hostname;
    if (type !== 'official homepage' && !HOST.test(host)) continue;
    const site = type === 'official homepage' && !HOST.test(host) ? 'home' : host.match(HOST)[2];
    if (!by.has(site)) by.set(site, url);
  }
  return [...by.values()];
};
const about = (id) => {
  const a = info[id] || {}, life = a['life-span'] || {}, city = a['begin-area']?.name, land = a.area?.name;
  return { mb: id, ...((city || land) && { place: [...new Set([city, land].filter(Boolean))].join(', ') }), ...(life.begin && { from: life.begin.slice(0, 4) }), ...(life.end && { to: life.end.slice(0, 4) }), ...(life.ended && { over: true }) };
};
// Albums, EPs and singles. No live tapes, no best ofs.
const works = (id) => (records[id] || []).filter(([, kind, , more]) => /^(Album|EP|Single)$/.test(kind) && !more).map(([title, kind, year]) => [title, kind, year]).sort((a, b) => a[2].localeCompare(b[2]));
// Two bands are close when somebody played in both.
const members = new Map(), chosen = new Map();
let count = 0;
for (const [key, ids] of Object.entries(found)) {
  // Most songs wins. A tie between two bands with one name is not sure enough.
  const [first, second] = Object.entries(ids).sort((a, b) => b[1] - a[1]);
  if (second && second[1] === first[1]) { cand[key] = Object.keys(ids); continue; }
  const old = bands[key] || {};
  const list = works(first[0]);
  bands[key] = { ...old, ...about(first[0]), pages: [...new Set([...(old.pages || []), ...pages(first[0])])], ...(list.length && { records: list }) };
  chosen.set(first[0], key);
  count++;
}
for (const [id, key] of chosen) for (const [type, , who, name] of people[id] || []) {
  if (!/^(member of band|founder|is person|vocal|instrument)/.test(type)) continue;
  if (chosen.has(who)) for (const [a, b] of [[key, chosen.get(who)], [chosen.get(who), key]]) if (a !== b) near(a, b, name);
  members.set(who, [...(members.get(who) || []), [key, name]]);
}
for (const list of members.values()) for (const [a, name] of list) for (const [b] of list) if (a !== b) near(a, b, name);
function near(a, b, name) { const x = bands[a].near ??= []; if (!x.some(([k]) => k === b)) x.push([b, name]); }
await save('bands', bands);
if (process.argv[3]) await writeFile(process.argv[3], JSON.stringify(Object.fromEntries(Object.entries(cand).map(([key, ids]) => [key, ids.map((id) => ({ ...about(id), name: info[id]?.name, note: info[id]?.disambiguation, pages: pages(id) }))])), null, 1));
console.log(`${count} bands found by a song, ${Object.keys(cand).length} only by name.`);
