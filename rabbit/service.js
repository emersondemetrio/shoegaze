// The rabbit, on my server. It listens to every song it does not know yet, from the free 30 seconds that Deezer and Apple give, and writes down how it sounds.
// It looks for new songs every hour, also for the ones added on the site. A song without a preview is tried again after two weeks. No audio is kept.
//   /sound.json  what the site reads (server/server.js passes it on)     /health  how far it is
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { finder } from './find.js';
import { make, pack, SIZE } from './recipe.js';
const here = import.meta.dirname, near = (...paths) => import(paths.map((p) => join(here, p)).find(existsSync));
const { makeCatalog } = await near('../catalog.js', '../src/lib/catalog.js'), { measure } = await near('sound.js', '../tools/sound.js');

const env = process.env, DATA = env.DATA || '/data', SITE = env.SITE || 'http://shoegaze:8080', DB = env.DB || 'https://db.shoegaze.io', AGAIN = 14 * 86400000;
mkdirSync(DATA, { recursive: true });
const db = new DatabaseSync(join(DATA, 'rabbit.db')), find = finder({ ...(env.DEEZER && { deezer: env.DEEZER, apple: env.APPLE, slow: [0, 0] }) });
db.exec('pragma journal_mode = wal; create table if not exists heard (id text primary key, v blob, source text, at integer not null)');
const OUT = join(DATA, 'sound.json'), RECIPE = join(DATA, 'recipe.json'), now = { state: 'waking up', songs: 0, heard: 0, left: 0 };
const all = () => new Map(db.prepare('select * from heard').all().map((r) => [r.id, { ...r, v: r.v && Array.from(new Float32Array(r.v.buffer.slice(r.v.byteOffset, r.v.byteOffset + r.v.byteLength))) }]));
const keep = (id, v, source) => db.prepare('insert or replace into heard values (?, ?, ?, ?)').run(id, v ? new Uint8Array(Float32Array.from(v).buffer) : null, source, Date.now());

// mp3 or m4a in, stereo sound in numbers out.
const decode = (bytes) => new Promise((done, fail) => {
  const p = spawn('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-ac', '2', '-ar', '22050', '-f', 'f32le', 'pipe:1'], { stdio: ['pipe', 'pipe', 'ignore'] }), out = [], timer = setTimeout(() => p.kill('SIGKILL'), 30000);
  p.stdout.on('data', (x) => out.push(x)); p.on('error', fail); p.stdin.on('error', () => {}); p.stdin.end(bytes);
  p.on('close', () => { clearTimeout(timer); const raw = Buffer.concat(out), n = Math.floor(raw.length / 8), ch = [new Float32Array(n), new Float32Array(n)]; for (let i = 0; i < n; i++) { ch[0][i] = raw.readFloatLE(i * 8); ch[1][i] = raw.readFloatLE(i * 8 + 4); } done({ length: n, numberOfChannels: 2, getChannelData: (c) => ch[c] }); });
});
// The key of a song is a place on a circle, so it says nothing as a number.
async function listen(url) { const { key, ...x } = measure(await decode(await find.bytes(url))); const v = Object.values(x); if (!v.every(Number.isFinite)) throw new Error('not a sound'); return v; }

async function catalog() {
  const get = (url) => fetch(url, { signal: AbortSignal.timeout(30000) }).then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
  const files = await Promise.all(['songs', 'links', 'playlists', 'mine', 'moods', 'covers'].map((n) => get(`${SITE}/data/${n}.json`))), wall = await get(DB + '/api/shoegaze/wall');
  const splits = Object.fromEntries(Object.entries(wall.songs).filter(([, x]) => x.split).map(([id, x]) => [id, x.split]));
  return makeCatalog(files, [], {}, [], splits, wall.added || []).all.filter((s) => !wall.songs[s.id]?.gone);
}

function write(songs, heard) {
  const known = songs.filter((s) => heard.get(s.id)?.v);
  let recipe = existsSync(RECIPE) ? JSON.parse(readFileSync(RECIPE)) : null;
  // A new recipe when there is a lot more to learn from. Until then the old one stays.
  if (!recipe || known.length > recipe.songs * 1.05) {
    now.state = 'writing the recipe'; recipe = make(known.map((s) => ({ by: s.by, v: heard.get(s.id).v }))); writeFileSync(RECIPE, JSON.stringify(recipe));
    console.log(`recipe from ${known.length} songs: ${recipe.way}. Another song of the band in the closest 5%: plain ${(recipe.said.plain * 100).toFixed(1)}%, bands ${(recipe.said.bands * 100).toFixed(1)}%`);
  }
  const bands = {}, by = new Map(); for (const s of known) { if (!by.has(s.by)) by.set(s.by, []); by.get(s.by).push(heard.get(s.id).v); }
  // A song that could not be heard starts a chain with the sound of its band.
  for (const s of songs) if (!heard.get(s.id)?.v) { const others = by.get(s.by), v = others ? others[0].map((_, i) => others.reduce((sum, o) => sum + o[i], 0) / others.length) : heard.get('band ' + s.by)?.v; if (v) bands[s.id] = pack(recipe, v); }
  const text = JSON.stringify({ songs: Object.fromEntries(known.map((s) => [s.id, pack(recipe, heard.get(s.id).v)])), bands });
  writeFileSync(OUT + '.new', text); renameSync(OUT + '.new', OUT);
}

let busy = false;
async function round() {
  if (busy) return; busy = true;
  try {
    const songs = await catalog(), heard = all(), tired = (x) => x && Date.now() - x.at < AGAIN;
    const todo = songs.filter((s) => !heard.get(s.id)?.v && !tired(heard.get(s.id)));
    Object.assign(now, { state: 'listening', songs: songs.length, heard: songs.filter((s) => heard.get(s.id)?.v).length, left: todo.length });
    let failed = 0, fresh = 0; const from = {};
    for (const s of todo) {
      try { const hit = await find.song(s); const v = hit && await listen(hit.preview); keep(s.id, v, hit?.from || ''); heard.set(s.id, { v, at: Date.now() }); if (v) { fresh++; now.heard++; from[hit.from] = (from[hit.from] || 0) + 1; } failed = 0; }
      catch (error) { if (++failed > 12) throw error; } // it was not the song, so it is tried again in an hour
      if (--now.left % 250 === 0) console.log(`${now.left} left, ${now.heard} of ${now.songs} heard, this time ${JSON.stringify(from)}`);
    }
    const bands = new Map(songs.map((s) => [s.by, s])), known = new Set(songs.filter((s) => heard.get(s.id)?.v).map((s) => s.by));
    for (const [by, s] of bands) { const id = 'band ' + by; if (known.has(by) || heard.get(id)?.v || tired(heard.get(id))) continue; try { const hit = await find.band(s.name), v = hit && await listen(hit.preview); keep(id, v, hit?.from || ''); heard.set(id, { v, at: Date.now() }); if (v) fresh++; } catch { /* in an hour */ } }
    if ((fresh || !existsSync(OUT)) && now.heard > SIZE * 4) { write(songs, heard); console.log(`${now.heard} of ${songs.length} songs heard, ${fresh} new`); }
    now.state = 'asleep';
  } catch (error) { now.state = 'stopped: ' + error.message; console.error(now.state); } finally { busy = false; now.at = new Date().toISOString(); }
}

createServer((req, res) => {
  if (req.url === '/sound.json' && existsSync(OUT)) return res.writeHead(200, { 'content-type': 'application/json' }).end(readFileSync(OUT));
  if (req.url === '/health') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(now));
  res.writeHead(404).end('not yet');
}).listen(env.PORT || 8080, () => console.log('the rabbit is awake'));
round(); setInterval(round, 3600000);
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { db.close(); process.exit(0); });
