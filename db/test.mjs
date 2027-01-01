// Tries the real database from start to end, on a throwaway copy. Never on the real one: it makes an account.
//   DB=http://pocketbase:8090 OLD=http://old:8080 node db/test.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
const DB = process.env.DB, OLD = process.env.OLD, D = '11111111-1111-4111-8111-111111111111', D2 = '22222222-2222-4222-8222-222222222222', S = 'ff38a2206c', L = '2026-12-29T10:00:00.000Z';
const ask = async (url, body, token, method = 'POST') => {
  const r = await fetch(url, { method, headers: { 'content-type': 'application/json', origin: 'https://shoegaze.io', ...(token && { authorization: token }) }, ...(body && { body: JSON.stringify(body) }) });
  return { status: r.status, cors: r.headers.get('access-control-allow-origin'), ...(await r.json().catch(() => ({}))) };
};
const wait = async (url) => { for (let i = 0; i < 90; i++) { try { if ((await fetch(url)).ok) return; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 2000)); } throw new Error('never came up: ' + url); };
const pause = (s) => new Promise((r) => setTimeout(r, s * 1000));
const api = (path, ...x) => ask(`${DB}/api/${path}`, ...x);
let ok = 0, bad = 0;
const t = async (name, f) => { try { await f(); ok++; console.log('ok  ', name); } catch (e) { bad++; console.log('BAD ', name, '|', String(e.message).slice(0, 400).replace(/\n/g, ' ')); } };
const is = (r, status) => assert.equal(r.status, status, JSON.stringify(r).slice(0, 300));

await wait(DB + '/api/health'); await wait(OLD + '/api/health');
const key = (await ask(OLD + '/api/plays', { claim: true })).key;
for (const [device, n] of [[D, 3], [D2, 5]]) await ask(OLD + '/api/plays', { device, plays: { [S]: { s: n, p: n, f: 1, l: L } } }, 'Bearer ' + key);
const me = { email: 'me@example.com', password: 'first-password' }, setup = { key, device: D, ...me, names: { [S]: 'Whirr - Drain' } };
let token, boss;
const enter = async (password = me.password) => { const r = await api('collections/users/auth-with-password', { identity: me.email, password }); return r; };

await t('empty at first', async () => { const r = await api('shoegaze/wall', null, null, 'GET'); is(r, 200); assert.deepEqual([r.ready, r.songs], [false, {}]); assert.equal(r.cors, 'https://shoegaze.io'); });
await t('no account without the key', async () => { is(await api('shoegaze/setup', { ...setup, key: '0'.repeat(48) }), 403); is(await api('shoegaze/setup', { ...setup, key: undefined }), 403); });
await t('no account with a short password', async () => { is(await api('shoegaze/setup', { ...setup, password: 'short' }), 400); });
await t('nobody signs up', async () => { const r = await api('collections/users/records', { ...me, email: 'x@example.com', passwordConfirm: me.password, role: 'admin' }); assert.ok(r.status >= 400, r.status); });
await pause(61);
await t('the admin is made', async () => is(await api('shoegaze/setup', setup), 200));
await t('only once', async () => is(await api('shoegaze/setup', { ...setup, email: 'thief@example.com' }), 409));
await t('sign in', async () => { const r = await enter(); is(r, 200); assert.equal(r.record.role, 'admin'); token = r.token; const life = JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).exp - Date.now() / 1000; assert.ok(life > 89 * 86400, 'days ' + life / 86400); });
await t('wrong password', async () => is(await enter('nope-nope-nope'), 400));
await t('refresh', async () => is(await api('collections/users/auth-refresh', {}, token), 200));
await t('old plays came along, a device does not get its own', async () => { const r = await api('shoegaze/plays', { device: D, plays: { [S]: { s: 4, p: 4, f: 2, l: L } } }, token); is(r, 200); assert.deepEqual(r.others[S], { s: 5, p: 5, f: 1, l: L }); });
await t('a count never goes down', async () => { await api('shoegaze/plays', { device: D, plays: { [S]: { s: 1, l: L } } }, token); const r = await api('shoegaze/plays', { device: D2, plays: {} }, token); assert.equal(r.others[S].s, 9); });
await t('stars and the rest', async () => {
  is(await api('shoegaze/wall', { songs: { [S]: { star: L, grade: 9, moods: ['dark', 'hazy'], video: { v: 'bw_g_JRnvMY', t: 0 } } }, bands: { whirr: { follow: L, pages: ['https://whirr.bandcamp.com'] } }, names: { [S]: 'Whirr - Drain' } }, token), 200);
  is(await api('shoegaze/wall', { songs: { [S]: { star: '', nope: L } } }, token), 200);
  const r = await api('shoegaze/wall', null, null, 'GET');
  assert.deepEqual([r.ready, r.songs, r.bands], [true, { [S]: { star: '', nope: L, grade: 9, moods: ['dark', 'hazy'], video: { v: 'bw_g_JRnvMY', t: 0 } } }, { whirr: { follow: L, pages: ['https://whirr.bandcamp.com'] } }]);
});
await t('every play is kept with its moment, once', async () => {
  const at = (n) => new Date(Date.now() - n * 60000).toISOString(), list = [[S, at(1)], [S, at(9)], [S, at(5)]];
  is(await api('shoegaze/listens', { list }), 401);
  const r = await api('shoegaze/listens', { list, names: { [S]: 'Whirr - Drain' } }, token); is(r, 200); assert.deepEqual([r.total, r.list], [3, [list[0], list[2], list[1]]]);
  assert.equal((await api('shoegaze/listens', { list }, token)).total, 3); assert.equal((await api('shoegaze/listens', {}, token)).total, 3);
  for (const x of [[['nope', at(1)]], [[S, 'yesterday']], [[S, '']], [[S, at(-9000)]], 'x']) is(await api('shoegaze/listens', { list: x }, token), 400);
});
await t('an album is split into songs, and is one again', async () => {
  const split = { v: 'UKAdDTilUE4', songs: [{ t: 0, title: 'One' }, { t: 200, title: '둘' }] };
  is(await api('shoegaze/wall', { songs: { [S]: { split } } }, token), 200); assert.deepEqual((await api('shoegaze/wall', null, null, 'GET')).songs[S].split, split);
  for (const x of [{ v: 'x', songs: split.songs }, { v: split.v, songs: [{ t: 0, title: 'One' }] }, { v: split.v, songs: [{ t: -1, title: 'a' }, { t: 1, title: 'b' }] }, 'x']) is(await api('shoegaze/wall', { songs: { [S]: { split: x } } }, token), 400);
  is(await api('shoegaze/wall', { songs: { [S]: { split: null } } }, token), 200); assert.equal((await api('shoegaze/wall', null, null, 'GET')).songs[S].split, null);
  await api('shoegaze/wall', { songs: { [S]: { split } } }, token);
});
await t('the colors belong to the account', async () => { is(await api('shoegaze/colors', { name: 'pipe dreams' }, token), 200); is(await api('shoegaze/colors', { name: '<b>' }, token), 400); is(await api('shoegaze/colors', { name: 'noise' }), 401); assert.equal((await api('collections/users/auth-refresh', {}, token)).record.colors, 'pipe dreams'); });
await t('the video belongs to the account', async () => { const now = async () => (await api('collections/users/auth-refresh', {}, token)).record.video; assert.equal(await now(), ''); is(await api('shoegaze/video', { on: true }, token), 200); assert.equal(await now(), 'on'); is(await api('shoegaze/video', { on: false }, token), 200); assert.equal(await now(), 'off'); is(await api('shoegaze/video', { on: 'yes' }, token), 400); is(await api('shoegaze/video', { on: true }), 401); });
await t('400 songs at once', async () => { const songs = Object.fromEntries(Array.from({ length: 400 }, (_, i) => [i.toString(16).padStart(10, '0'), { star: L }])), a = Date.now(); is(await api('shoegaze/wall', { songs }, token), 200); console.log('     ms', Date.now() - a); });
await t('nonsense changes nothing', async () => { for (const songs of [{ x: { star: L } }, { [S]: { star: 'x' } }, { [S]: { grade: 11 } }, { [S]: { constructor: 1 } }, { [S]: { video: { on: 'bandcamp', link: 'http://127.0.0.1/x' } } }, { [S]: { grade: 3 }, '0000000001': { grade: 'x' } }]) is(await api('shoegaze/wall', { songs }, token), 400); assert.equal((await api('shoegaze/wall', null, null, 'GET')).songs[S].grade, 9); });
await t('a stranger changes nothing', async () => { is(await api('shoegaze/wall', { songs: {} }), 401); is(await api('shoegaze/plays', { device: D, plays: {} }), 401); is(await api('shoegaze/wall', { songs: {} }, 'abc'), 401); });
await t('a stranger reads no accounts, plays or history', async () => { for (const x of ['users', 'plays', 'history', 'marks', 'bands']) { const r = await api(`collections/${x}/records`, null, null, 'GET'); assert.ok(r.status >= 400 || r.totalItems === 0 || r.items?.length === 0, x + JSON.stringify(r).slice(0, 200)); } });
await t('nobody writes past the routes', async () => { for (const x of ['users', 'plays', 'marks']) { const r = await api(`collections/${x}/records`, { song: S, email: 'q@q.qq', password: 'aaaaaaaaaa', passwordConfirm: 'aaaaaaaaaa', role: 'admin' }, token); assert.ok(r.status >= 400, x); } });
await t('the same password opens the dashboard', async () => { const r = await api('collections/_superusers/auth-with-password', { identity: me.email, password: me.password }); is(r, 200); boss = r.token; });
await t('dashboard sees one admin, no leftover, and the settings', async () => {
  const a = await api('collections/_superusers/records', null, boss, 'GET'); assert.equal(a.items.length, 1, JSON.stringify(a.items.map((x) => x.email)));
  const s = await api('settings', null, boss, 'GET'); assert.deepEqual([s.backups.cron, s.backups.cronMaxKeep, s.rateLimits.enabled, s.rateLimits.rules.length, s.trustedProxy.headers[0], s.meta.appName], ['0 6 * * *', 14, true, 6, 'X-Forwarded-For', 'shoegaze']);
  const h = await api('collections/history/records?perPage=1', null, boss, 'GET'); assert.ok(h.totalItems > 400, h.totalItems);
});
await t('a backup can be made', async () => { const r = await api('backups', { name: 'try.zip' }, boss); is(r, 204); const l = await fetch(DB + '/api/backups', { headers: { authorization: boss } }).then((x) => x.json()); assert.ok(l.some((x) => x.key === 'try.zip' && x.size > 1000)); });
await pause(61);
await t('guessing passwords stops', async () => { const all = []; for (let i = 0; i < 8; i++) all.push((await enter('guess-' + i)).status); assert.ok(all.includes(429), all.join()); });
await pause(61);
await t('new password signs out the old session', async () => { is(await api('shoegaze/password', { old: 'x', password: 'third-password' }, token), 400); is(await api('shoegaze/password', { old: me.password, password: 'third-password' }, token), 200); is(await api('shoegaze/plays', { device: D, plays: {} }, token), 401); me.password = 'third-password'; const r = await enter(); is(r, 200); token = r.token; is(await api('collections/_superusers/auth-with-password', { identity: me.email, password: 'third-password' }), 200); });
await t('sign out everywhere', async () => { is(await api('shoegaze/signout', {}, token), 200); is(await api('collections/users/auth-refresh', {}, token), 401); });
await pause(61);
const she = { email: 'she@example.com', password: 'her-password' }; let hers;
const songs = async (t) => (await api('shoegaze/mine', null, t, 'GET')).songs;
await t('anybody signs up, and starts with the favorites', async () => {
  is(await api('shoegaze/join', { email: 'nope', password: 'long-enough' }), 400); is(await api('shoegaze/join', { ...she, password: 'short' }), 400);
  is(await api('shoegaze/join', she), 200); is(await api('shoegaze/join', she), 409);
  const r = await api('collections/users/auth-with-password', { identity: she.email, password: she.password }); is(r, 200); hers = r.token; assert.ok(!r.record.role);
  const own = await songs(hers), site = (await api('shoegaze/wall', null, null, 'GET')).songs, stars = (x) => Object.keys(x).filter((id) => x[id].star).sort();
  assert.ok(stars(own).length > 0); assert.deepEqual(stars(own), stars(site)); assert.ok(Object.values(own).every((x) => x.grade === undefined && x.moods === undefined));
});
await t('her changes are hers', async () => {
  const site = (await api('shoegaze/wall', null, null, 'GET')).songs, id = Object.keys(await songs(hers))[0];
  is(await api('shoegaze/mine', { songs: { [id]: { star: '', grade: 3 } }, lists: { abcd: { name: 'Hers', songs: [S] } } }, hers), 200);
  const own = await api('shoegaze/mine', null, hers, 'GET'); assert.equal(own.songs[id].star, ''); assert.equal(own.songs[id].grade, 3); assert.deepEqual(own.lists.abcd.songs, [S]);
  const now = await api('shoegaze/wall', null, null, 'GET'); assert.deepEqual(now.songs, site); assert.deepEqual(now.lists, {});
});
await t('she cannot change the site', async () => {
  is(await api('shoegaze/wall', { songs: { [S]: { star: '' } } }, hers), 403);
  for (const x of [{ songs: { [S]: { gone: L } } }, { songs: { [S]: { video: { v: 'abcdefghijk', t: 0 } } } }, { songs: { [S]: { split: null } } }, { bands: { whirr: { pages: ['https://a.b'] } } }, { lists: { abcd: { songs: ['x'] } } }, { lists: { 'a b': { name: 'x' } } }, { lists: { wxyz: { songs: [] } } }]) is(await api('shoegaze/mine', x, hers), 400);
});
const r2 = await enter(); token = r2.token;
await t('the admin\'s playlists are the site\'s, and can go and come back', async () => {
  is(await api('shoegaze/wall', { lists: { late: { name: 'Late night', songs: [S, S] } } }, token), 200);
  assert.equal((await api('shoegaze/wall', null, null, 'GET')).lists.late.name, 'Late night');
  is(await api('shoegaze/wall', { lists: { late: { gone: true } } }, token), 200); assert.equal((await api('shoegaze/wall', null, null, 'GET')).lists.late.gone, true);
  is(await api('shoegaze/wall', { lists: { late: { gone: false } } }, token), 200); assert.deepEqual((await api('shoegaze/wall', null, null, 'GET')).lists.late.songs, [S, S]);
  assert.equal((await api('shoegaze/mine', null, hers, 'GET')).lists.late, undefined);
});
// A small YouTube of our own (the database needs YOUTUBE_KEY=k and YOUTUBE_API=http://<this machine>:8145).
if (process.env.YT) await t('songs from YouTube: only the admin, added and taken back', async () => {
  const text = '0:00 Sun Chair - Glass\n3:00 Velvet - Fade\n7:00 Whirr - Drain';
  createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), gone = u.search.includes('PLgone'), key = q.headers['x-goog-api-key'] === 'k';
    const x = { '/playlists': { items: [{ snippet: { title: 'Finds é 둘' } }] }, '/playlistItems': { items: [{ contentDetails: { videoId: 'aaaaaaaaaaa' } }, { contentDetails: { videoId: 'goneaaaaaaa' } }] },
      '/videos': { items: [{ id: 'aaaaaaaaaaa', snippet: { title: 'Mix', channelTitle: 'x', description: u.searchParams.get('id')?.includes('goneaaaaaaa') ? text : '' }, contentDetails: { duration: 'PT1H2M3S' }, status: { embeddable: true } }] },
      '/commentThreads': { items: [{ snippet: { topLevelComment: { snippet: { textDisplay: text } } } }] } }[u.pathname];
    r.writeHead(!key ? 403 : gone ? 404 : 200, { 'content-type': 'application/json' }); r.end(JSON.stringify(key && !gone ? x : { error: { errors: [{ reason: 'no' }] } }));
  }).listen(8145).unref();
  for (const p of ['look', 'add', 'added']) { is(await api('shoegaze/' + p, {}), 401); is(await api('shoegaze/' + p, {}, hers), 403); }
  let r = await api('shoegaze/look', { list: 'PLabcdefghijkl' }, token); is(r, 200); assert.deepEqual([r.name, r.gone, r.videos[0].len, r.videos[0].text, r.videos[0].comments], ['Finds é 둘', 1, 3723, text, []]);
  r = await api('shoegaze/look', { video: 'aaaaaaaaaaa' }, token); is(r, 200); assert.deepEqual(r.videos[0].comments, [text]);
  is(await api('shoegaze/look', { list: 'PLgonegonegone' }, token), 400); is(await api('shoegaze/look', { video: '?' }, token), 400);
  const row = (song, title, at) => ({ song, artist: 'Sun Chair', title, album: '', v: 'aaaaaaaaaaa', t: at, e: at + 100 }), A = 'aaaaaaaaa1', B = 'aaaaaaaaa2', wall = async () => api('shoegaze/wall', null, null, 'GET');
  for (const x of [{ rows: [] }, { rows: [{ ...row(A, 'x', 0), v: 'no' }] }, { rows: [row(A, '', 0)] }]) is(await api('shoegaze/add', x, token), 400);
  const all = { name: 'Mix', rows: [row(A, 'Glass', 0), row(B, '둘', 180)], lists: [{ id: 'zmix1', name: 'Mix', songs: [A, B] }] };
  is(await api('shoegaze/add', all, token), 200); is(await api('shoegaze/add', all, token), 200); r = await wall();
  assert.deepEqual(r.added, [[A, 'Sun Chair', 'Glass', '', 'aaaaaaaaaaa', 0, 100], [B, 'Sun Chair', '둘', '', 'aaaaaaaaaaa', 180, 280]]); assert.deepEqual(r.lists.zmix1.songs, [A, B]);
  const { list } = await api('shoegaze/added', {}, token); assert.deepEqual(list.map((x) => [x.name, x.songs]), [['Mix', 2]]);
  is(await api('shoegaze/added', { takeBack: list[0].batch }, token), 200); r = await wall(); assert.deepEqual(r.added, []); assert.equal(r.lists.zmix1.gone, true);
});
await t('she can delete her account, the admin cannot', async () => { is(await api('shoegaze/leave', { password: 'x' }, hers), 400); is(await api('shoegaze/leave', { password: me.password }, token), 403); is(await api('shoegaze/leave', { password: she.password }, hers), 200); is(await api('shoegaze/mine', null, hers, 'GET'), 401); });
console.log(`done: ${ok} ok, ${bad} bad`);
