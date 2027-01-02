// Keeps copies of what can't be made again, and reads the list of every shoegaze band for the Yellow Book. On my own server, next to the site.
//   database: the newest copy PocketBase made of itself (db/pb_migrations/1799800000_copies.js). It is opened and checked before it counts. The last 30 days stay, and the first one of every month.
//   wall: what everybody sees of it (favorites, grades, moods, stories), as text, once a day. 30 days too.
//   bands: once a month, out of the full copy of MusicBrainz (tools/scene.mjs). The site takes /scene.json from here.
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const env = process.env, DATA = env.DATA || '/data', FROM = env.BACKUPS || '/database/data/backups', DB = env.DB || 'https://db.shoegaze.io', SITE = env.SITE || 'http://shoegaze:8080', HERE = import.meta.dirname;
const now = { database: null, wall: null, bands: null }, day = (t = Date.now()) => new Date(t).toISOString().slice(0, 10), DAY = 86400000;
for (const x of ['database', 'wall', 'bands']) mkdirSync(join(DATA, x), { recursive: true });
const sh = (text, minutes = 5) => new Promise((done, fail) => { execFile('bash', ['-c', 'set -euo pipefail\n' + text], { timeout: minutes * 60000, maxBuffer: 1 << 24 }, (e, out, err) => (e ? fail(new Error((err || e.message).slice(-600))) : done(out.trim()))); });
function forget(folder, kind) { // what is older than 30 days, but never the first of a month
  const names = readdirSync(folder).filter((n) => n.endsWith(kind)).sort(), months = new Set();
  for (const n of names) { const month = n.slice(0, 7), first = !months.has(month); months.add(month); if (!first && Date.parse(n.slice(0, 10)) < Date.now() - 30 * DAY) rmSync(join(folder, n)); }
}

async function database() {
  if (!existsSync(FROM)) return;
  const last = readdirSync(FROM).filter((n) => n.endsWith('.zip')).map((n) => [statSync(join(FROM, n)).mtimeMs, n]).sort((a, b) => b[0] - a[0])[0];
  if (!last || Date.now() - last[0] < 120000) return; // none, or it is still being written
  const to = join(DATA, 'database', day(last[0]) + '.zip'); if (existsSync(to)) { now.database ??= day(last[0]); return; }
  const box = mkdtempSync(join(tmpdir(), 'copy-'));
  try {
    copyFileSync(join(FROM, last[1]), join(box, 'x.zip')); await sh(`cd '${box}' && unzip -q x.zip -d x`);
    const db = new DatabaseSync(join(box, 'x', 'data.db')), whole = db.prepare('pragma integrity_check').get().integrity_check, people = db.prepare('select count(*) n from users').get().n; db.close();
    if (whole !== 'ok' || !people) throw new Error(`the copy is broken: ${whole}, ${people} accounts`);
    copyFileSync(join(box, 'x.zip'), to + '.new'); renameSync(to + '.new', to); forget(join(DATA, 'database'), '.zip'); now.database = day(last[0]);
    console.log(`database of ${now.database}: whole, ${Math.round(statSync(to).size / 1024)} KB`);
  } finally { rmSync(box, { recursive: true, force: true }); }
}

async function wall() {
  const folder = join(DATA, 'wall'), to = join(folder, day() + '.json'); if (existsSync(to)) { now.wall ??= day(); return; }
  const r = await fetch(DB + '/api/shoegaze/wall', { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('wall ' + r.status);
  const a = await r.json(), old = readdirSync(folder).filter((n) => n.endsWith('.json')).sort().at(-1), b = old && JSON.parse(readFileSync(join(folder, old)));
  for (const k of ['songs', 'bands', 'lists']) { if (!a[k]) throw new Error('no ' + k); for (const id in b?.[k]) if (!a[k][id]) console.error(`${day()}: ${id} of ${old} is not in the database any more`); }
  writeFileSync(to, JSON.stringify(a)); forget(folder, '.json'); now.wall = day(); console.log(`wall of ${now.wall}`);
}

// The third of the month, like before. It takes most of an hour and gigabytes, and nothing of that is kept but the names.
const LIST = join(DATA, 'bands', 'scene.json');
async function bands() {
  if (existsSync(LIST)) { const at = statSync(LIST).mtimeMs, third = new Date(); third.setUTCDate(3); third.setUTCHours(5, 41, 0, 0); now.bands ??= day(at); if (Date.now() < third.getTime() || at >= third.getTime()) return; }
  else { const r = await fetch(SITE + '/data/scene.json', { signal: AbortSignal.timeout(30000) }); if (!r.ok) return; const text = await r.text(); if (JSON.parse(text).length < 1000) return; writeFileSync(LIST, text); now.bands = day(); return; }
  const scene = [join(HERE, 'scene.mjs'), join(HERE, '..', 'tools', 'scene.mjs')].find(existsSync);
  await sh(`export OUT='${LIST}' FOUND=$(mktemp)
from=https://data.metabrainz.org/pub/musicbrainz/data/json-dumps; last=$(curl -fsSL --retry 5 $from/LATEST)
for what in artist release-group; do curl -fsSL --retry 5 "$from/$last/$what.tar.xz" | tar -xJO "mbdump/$what" | node '${scene}' add; done
node '${scene}' save; rm -f "$FOUND"`, 300);
  now.bands = day(); console.log(`bands of ${now.bands}: ${JSON.parse(readFileSync(LIST)).length}`);
}

let busy = false;
async function round() {
  if (busy) return; busy = true;
  for (const [name, job] of Object.entries({ database, wall, bands })) try { await job(); } catch (error) { console.error(name, error.message); }
  busy = false;
}
createServer((req, res) => {
  if (req.url === '/scene.json' && existsSync(LIST)) return res.writeHead(200, { 'content-type': 'application/json' }).end(readFileSync(LIST));
  if (req.url === '/health') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(now));
  res.writeHead(404).end();
}).listen(env.PORT || 8080, () => console.log('the keeper is awake'));
round(); setInterval(round, 1800000);
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(0));
