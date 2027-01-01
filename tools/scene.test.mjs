// The list of every band: read page by page, patient when MusicBrainz is busy, and never thrown away for a bad one.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scene } from '../server/scene.js';
const tag = (count) => [{ name: 'shoegaze', count }], artists = Array.from({ length: 230 }, (_, i) => ({ id: 'a' + i, name: 'Band ' + i, tags: tag(i === 7 ? 0 : 1) }));
const records = [{ tags: tag(2), 'artist-credit': [{ artist: { id: 'r1', name: 'Only Records' } }] }, { tags: tag(1), 'artist-credit': [{ artist: { id: 'v', name: 'Various Artists' } }] }];
let busy = 2, empty = false;
const web = createServer((req, res) => {
  if (busy-- > 0) return res.writeHead(503).end('{}');
  const u = new URL(req.url, 'http://x'), at = Number(u.searchParams.get('offset')), all = empty ? [] : u.pathname.endsWith('artist') ? artists : records;
  assert.match(req.headers['user-agent'], /shoegaze\.io/);
  res.end(JSON.stringify({ count: all.length, [u.pathname.endsWith('artist') ? 'artists' : 'release-groups']: all.slice(at, at + 100) }));
});
await new Promise((r) => { web.listen(0, r); }); after(() => web.close());
const folder = mkdtempSync(join(tmpdir(), 'scene')), set = { from: `http://localhost:${web.address().port}/`, wait: 1 }, keep = setInterval(() => {}, 1000); after(() => clearInterval(keep));
test('it reads all pages', async () => {
  const s = scene(folder, set); await s.fresh();
  assert.equal(s.bands.length, 230); assert.ok(s.bands.includes('Only Records') && !s.bands.includes('Band 7') && !s.bands.includes('Various Artists'));
  assert.equal(scene(folder, set).bands.length, 230);
});
test('a bad reading changes nothing', async () => {
  const path = join(folder, 'scene.json'), x = JSON.parse(readFileSync(path)); writeFileSync(path, JSON.stringify({ ...x, at: 1 })); empty = true;
  const s = scene(folder, set), say = console.error; console.error = () => {}; await s.fresh(); console.error = say; assert.equal(s.bands.length, 230);
});
