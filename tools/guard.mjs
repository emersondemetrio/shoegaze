// Stops a commit that would lose a song, a link, a video or a note.
import { execFileSync } from 'node:child_process';
import { load } from './lib.mjs';

const before = (name) => {
  try { return JSON.parse(execFileSync('git', ['show', `HEAD:public/data/${name}.json`], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })); } catch { return null; }
};
const lost = [];
// A song in removed.json was taken out on purpose, and is all still there.
const now = new Map([...(await load('songs')).songs, ...await load('removed')].map((s) => [s.id, s]));
for (const old of [...before('songs')?.songs || [], ...before('removed') || []]) {
  const song = now.get(old.id);
  if (!song) { lost.push(`song: ${old.artist} - ${old.title}`); continue; }
  for (const f of ['album', 'year', 'note', 'embed']) if (old[f] && !song[f]) lost.push(`${f} of ${old.title}`);
  for (const url of Object.values(old.links || {})) if (!Object.values(song.links || {}).includes(url)) lost.push(`link: ${url}`);
  for (const x of old.videos || []) if (!song.videos?.some((y) => y.v === x.v && y.t === x.t)) lost.push(`video: ${x.v} at ${x.t}`);
}
for (const [file, key] of [['playlists', 'playlists'], ['mine', null]]) {
  const read = (x) => (key ? x?.[key] : x) || [], kept = new Map(read(await load(file)).map((p) => [p.n, new Set(p.songs)]));
  for (const p of read(before(file))) for (const id of p.songs) if (!kept.get(p.n)?.has(id)) lost.push(`${id} from ${p.name}`);
}
const links = await load('links');
for (const [id, old] of Object.entries(before('links') || {})) {
  if (!links[id]) { lost.push(`links of ${id}`); continue; }
  for (const f of ['links', 'artistLinks']) for (const site of Object.keys(old[f] || {})) if (!links[id][f]?.[site]) lost.push(`${site} of ${id}`);
}
const bands = await load('bands');
for (const [key, old] of Object.entries(before('bands') || {})) for (const url of old.pages || []) if (!bands[key]?.pages?.includes(url)) lost.push(`${url} of ${key}`);
if (lost.length) { console.error(`This would lose ${lost.length} things, so nothing was saved:\n${lost.slice(0, 20).join('\n')}`); process.exit(1); }
console.log('Nothing lost.');
