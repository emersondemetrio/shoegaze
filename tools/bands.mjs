// Turns the export of tools/bands.js into public/data/bands.json. Only bands that were found by one of our songs go in.
// The ones found by name alone go to a list for Emerson to look at: node tools/bands.mjs EXPORT.json [GUESSES.json]
import { readFile, writeFile } from 'node:fs/promises';
import { load, save } from './lib.mjs';

const { found, cand, info, urls } = JSON.parse(await readFile(process.argv[2], 'utf8'));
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
let count = 0;
for (const [key, ids] of Object.entries(found)) {
  // Most songs wins. A tie between two bands with one name is not sure enough.
  const [first, second] = Object.entries(ids).sort((a, b) => b[1] - a[1]);
  if (second && second[1] === first[1]) { cand[key] = Object.keys(ids); continue; }
  const old = bands[key] || {};
  bands[key] = { ...about(first[0]), ...old, pages: [...new Set([...(old.pages || []), ...pages(first[0])])] };
  count++;
}
await save('bands', bands);
if (process.argv[3]) await writeFile(process.argv[3], JSON.stringify(Object.fromEntries(Object.entries(cand).map(([key, ids]) => [key, ids.map((id) => ({ ...about(id), name: info[id]?.name, note: info[id]?.disambiguation, pages: pages(id) }))])), null, 1));
console.log(`${count} bands found by a song, ${Object.keys(cand).length} only by name.`);
