// Makes public/data/covers.json out of round.json (branch "round"): the four main colors of the record each song is on. No picture is kept.
//   node tools/covers.mjs round.json
import { readFile, writeFile } from 'node:fs/promises';
import { artistKey } from '../src/lib/catalog.js';
const X = JSON.parse(await readFile(process.argv[2], 'utf8')), { songs } = JSON.parse(await readFile('public/data/songs.json', 'utf8'));
// Another band with the same name, or nobody can say.
const NOT = new Set(['cull', 'deathbrain', 'cuts', 'persica3', 'outoftouch']);
// A record that has its own look on the photo page keeps it.
const LOOK = { 'colour trip': 'colour trip' };
const sets = [], at = new Map(), of = {};
for (const s of songs) {
  const id = X.band[artistKey(s.artist || '')], g = X.on[s.id]; if (!g || NOT.has(artistKey(s.artist))) continue;
  const record = (X.records[id] || []).find((r) => r[0] === g), four = LOOK[record?.[1].toLowerCase()] || X.covers[g]; if (!four) continue;
  if (!at.has(g)) { at.set(g, sets.length); sets.push(four); }
  of[s.id] = at.get(g);
}
await writeFile('public/data/covers.json', JSON.stringify({ sets, of }));
console.log('records', sets.length, 'songs', Object.keys(of).length);
