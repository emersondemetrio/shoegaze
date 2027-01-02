// Serves the site and the play counts. Only Node, no packages.
//   PORT, DATA (a folder for the database), LIVE (where version.txt is, more than one with a space between)
import { createServer } from 'node:http';
import { readFileSync, readdirSync, statSync, mkdirSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { brotliCompressSync, gzipSync, gunzipSync, constants } from 'node:zlib';
import { join, extname } from 'node:path';
import { plays } from './plays.js';
import { previews } from './preview.js';

const here = import.meta.dirname, DATA = process.env.DATA || join(here, 'data');
mkdirSync(join(DATA, 'copies'), { recursive: true });
const db = new DatabaseSync(join(DATA, 'plays.db'));
db.exec('pragma journal_mode = wal; pragma busy_timeout = 3000');
const count = plays(db);

// The whole site is small, so it stays in memory. Only what is in this list can be asked for.
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', txt: 'text/plain; charset=utf-8' };
const files = new Map();
const root = join(here, 'dist');
function hold(name, raw) {
  const kind = extname(name).slice(1), text = /^(html|js|css|json|svg|txt)$/.test(kind);
  files.set('/' + name.replaceAll('\\', '/'), {
    raw, type: TYPES[kind] || 'application/octet-stream', etag: `"${createHash('sha1').update(raw).digest('hex')}"`,
    br: text && brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }), gzip: text && gzipSync(raw),
  });
}
for (const name of readdirSync(root, { recursive: true })) { const path = join(root, name); if (statSync(path).isFile()) hold(name, readFileSync(path)); }

// Two files change without a new version: how the songs sound comes from the rabbit (rabbit/service.js), and the bands of the Yellow Book from the keeper (jobs/keeper.js).
// Until they answer, the file of the site stays. So it does when theirs knows a lot less.
const mine = (given, name) => given || (process.env.LIVE && `http://${name}:8080`), many = (x) => { const all = JSON.parse(x); return Object.keys(all.songs || all).length; };
const ASK = [['sound', mine(process.env.RABBIT, 'shoegaze-rabbit')], ['scene', mine(process.env.KEEPER, 'shoegaze-keeper')]].filter(([, from]) => from), got = {};
async function news() {
  for (const [name, from] of ASK) try {
    const r = await fetch(`${from}/${name}.json`, { signal: AbortSignal.timeout(20000) }); if (!r.ok) continue;
    const raw = Buffer.from(await r.arrayBuffer()), sum = createHash('sha1').update(raw).digest('hex'), file = `data/${name}.json`; if (sum === got[name] || many(raw) < many(files.get('/' + file).raw) * 0.9) continue;
    hold(file, raw); got[name] = sum; console.log(`${name}: ${many(raw)}`);
  } catch { /* in ten minutes */ }
}
if (ASK.length) { news(); setInterval(news, 600000); }

// Every page of the site has its own title, text and picture, for WhatsApp, Slack and the like.
const about = previews(root, files.get('/index.html').raw.toString(), process.env.DB || 'https://db.shoegaze.io');

const HEADERS = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'strict-transport-security': 'max-age=31536000' };
const say = (res, status, body, more) => res.writeHead(status, { ...HEADERS, 'content-type': 'application/json', 'cache-control': 'no-store', ...more }).end(JSON.stringify(body));
async function read(req) {
  const parts = []; let size = 0;
  for await (const part of req) { size += part.length; if (size > 1e6) return null; parts.push(part); }
  return Buffer.concat(parts).toString();
}
const web = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/api/plays') {
      if (req.method !== 'POST') return say(res, 405, { error: 'post only' });
      const text = await read(req);
      if (text === null) return say(res, 413, { error: 'too much' }, { connection: 'close' });
      let body; try { body = JSON.parse(text); } catch { return say(res, 400, { error: 'not json' }); }
      return say(res, ...count(body, (req.headers.authorization || '').replace(/^Bearer /, '')));
    }
    if (path === '/api/health') return say(res, 200, { version, ok: !!db.prepare('select 1').get() });
    if (req.method !== 'GET' && req.method !== 'HEAD') return say(res, 405, { error: 'get only' });
    if (path.startsWith('/card/')) {
      const picture = await about.picture(path.slice(6).replace(/\.jpg$/, ''));
      if (!picture) return res.writeHead(404, { ...HEADERS, 'content-type': 'text/plain' }).end('not found');
      return res.writeHead(200, { ...HEADERS, 'content-type': 'image/jpeg', 'content-length': picture.length, 'cache-control': 'public, max-age=86400' }).end(req.method === 'HEAD' ? undefined : picture);
    }
    if (path === '/' || about.isPage(path.slice(1))) {
      const page = gzipSync(await about.html(path.slice(1))), etag = `"${createHash('sha1').update(page).digest('hex')}"`;
      const plain = !/\bgzip\b/.test(String(req.headers['accept-encoding'] || '')), top = { ...HEADERS, 'content-type': TYPES.html, etag, vary: 'accept-encoding', 'cache-control': 'no-cache' };
      if (req.headers['if-none-match'] === etag) return res.writeHead(304, top).end();
      const send = plain ? gunzipSync(page) : page;
      return res.writeHead(200, { ...top, 'content-length': send.length, ...(!plain && { 'content-encoding': 'gzip' }) }).end(req.method === 'HEAD' ? undefined : send);
    }
    const file = files.get(path);
    if (!file) return res.writeHead(404, { ...HEADERS, 'content-type': 'text/plain' }).end('not found');
    const head = { ...HEADERS, 'content-type': file.type, etag: file.etag, vary: 'accept-encoding', 'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' };
    if (req.headers['if-none-match'] === file.etag) return res.writeHead(304, head).end();
    const takes = String(req.headers['accept-encoding'] || ''), how = file.br && /\bbr\b/.test(takes) ? 'br' : file.gzip && /\bgzip\b/.test(takes) ? 'gzip' : '';
    const body = how ? file[how] : file.raw;
    res.writeHead(200, { ...head, 'content-length': body.length, ...(how && { 'content-encoding': how }) }).end(req.method === 'HEAD' ? undefined : body);
  } catch (error) { if (!(error instanceof URIError)) console.error(error); if (!res.headersSent) say(res, error instanceof URIError ? 400 : 500, { error: 'something broke' }); else res.end(); }
});

// A new version, from my own builder or from GitHub: stop, and the container starts again with it.
let version = 0;
try { version = Number(readFileSync(join(here, 'version.txt'), 'utf8')); } catch { /* on this computer */ }
const stop = () => { web.close(() => { db.close(); process.exit(0); }); web.closeIdleConnections(); setTimeout(() => process.exit(0), 3000).unref(); };
if (process.env.LIVE) setInterval(async () => {
  for (const from of process.env.LIVE.split(' ')) try { const r = await fetch(from, { signal: AbortSignal.timeout(10000) }); if (r.ok && Number(await r.text()) > version) { console.log('a new version'); return stop(); } } catch { /* later */ }
}, 60000);
// A copy of the database for each of the last 14 days it ran.
function copy() {
  const folder = join(DATA, 'copies'), name = `plays-${new Date().toISOString().slice(0, 10)}.db`;
  try {
    if (!readdirSync(folder).includes(name)) db.prepare('vacuum into ?').run(join(folder, name));
    for (const old of readdirSync(folder).filter((x) => /^plays-.*\.db$/.test(x)).sort().slice(0, -14)) rmSync(join(folder, old));
  } catch (error) { console.error('no copy', error); }
}
copy(); setInterval(copy, 3600000);
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, stop);
web.listen(process.env.PORT || 8080, () => console.log(`shoegaze ${version}, ${files.size} files, port ${process.env.PORT || 8080}`));
