// Every shoegaze band out there, for the Yellow Book: public/data/scene.json. Reads the full copy of MusicBrainz, one artist or record per line:
//   tar -xJOf artist.tar.xz mbdump/artist | node tools/scene.mjs add
//   node tools/scene.mjs save
// The search of their site stops at 500 results, and this copy is made for taking all of it. Their tags are CC BY-NC-SA 3.0, so the book says where the names come from.
import { createInterface } from 'node:readline';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const TAGS = new Set(['shoegaze', 'shoegazing', 'blackgaze', 'nugaze', 'nu gaze', 'nu-gaze', 'doomgaze', 'grungegaze']), NOBODY = new Set(['Various Artists', '[unknown]', '[no artist]', '[anonymous]', '[traditional]']);
const FOUND = process.env.FOUND || '/tmp/scene.txt', OUT = process.env.OUT || new URL('../public/data/scene.json', import.meta.url);

// The band of a line, or null. A tag with no votes is one that people took back.
export function bandOf(line) {
  if (!/gaz(e|ing)/i.test(line)) return null; // most lines, and reading them all would take hours
  const x = JSON.parse(line), says = [...(x.tags || []), ...(x.genres || [])].some((t) => t.count > 0 && TAGS.has(t.name.toLowerCase()));
  const name = !says ? '' : x['artist-credit'] ? (x['artist-credit'].length === 1 ? x['artist-credit'][0].artist.name : '') : x.name;
  return name && !NOBODY.has(name) ? name : null;
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (process.argv[2] === 'add') {
    let lines = 0, found = 0;
    for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) { lines++; const name = bandOf(line); if (name) { found++; appendFileSync(FOUND, name + '\n'); } }
    console.log(`${found} of ${lines} lines`);
    if (lines < 100000) throw new Error('That was not the whole copy.');
  } else {
    const all = [...new Set(readFileSync(FOUND, 'utf8').split('\n').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en')), before = existsSync(OUT) ? JSON.parse(readFileSync(OUT)).length : 0;
    if (all.length < before * 0.8) throw new Error(`Only ${all.length} bands, there were ${before}.`);
    writeFileSync(OUT, '[\n' + all.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n');
    console.log(`${all.length} bands`);
  }
}
