// Tries the real database from start to end, on a throwaway copy. Never on the real one: it makes an account.
//   DB=http://pocketbase:8090 OLD=http://old:8080 node db/test.mjs
import assert from 'node:assert/strict';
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
await t('what plays is the same on every device, and only yours', async () => {
  const q = { by: 'aaaa', host: 'aaaa', kind: 'computer', song: S, list: 'all', queue: [S], second: 3.5, length: 200, going: true, shuffle: '', repeat: 'one' }, play = (state, more, who = token) => api('shoegaze/playing', { state, ...more }, who), now = () => api('shoegaze/playing', null, token, 'GET');
  is(await play(q, {}, null), 401); is(await now(), 200); assert.equal((await now()).state, undefined);
  for (const x of [{}, { ...q, by: '' }, { ...q, song: '<b>' }, { ...q, queue: 'x' }, { ...q, queue: ['?'] }, { ...q, queue: Array(401).fill(S) }]) is(await play(x), 400);
  is(await play(q), 200); let r = await now(); assert.deepEqual([r.rev, r.state.song, r.state.second, r.state.going, r.state.host], [1, S, 3.5, true, 'aaaa']); assert.ok(Math.abs(r.now - r.at) < 5000);
  // Another device takes the sound. The first one, which does not know yet, cannot take it back by only saying where it is.
  is(await play({ ...q, by: 'bbbb', host: 'bbbb' }), 200); r = await play(q, { beat: true }); assert.deepEqual([r.late, r.state.host], [true, 'bbbb']); assert.equal((await now()).rev, 2);
  const list = await api('collections/playing/records', null, null, 'GET'); assert.ok(list.status >= 400 || !list.items?.length);
  assert.ok((await api('collections/playing/records', { user: 'x', state: {} }, token)).status >= 400);
  is(await api('shoegaze/sync', { on: 'x' }, token), 400); is(await api('shoegaze/sync', { on: false }, token), 200); assert.equal((await now()).off, true); assert.equal((await play(q)).off, true);
  is(await api('shoegaze/sync', { on: true }, token), 200); r = await now(); assert.deepEqual([r.off, r.state], [undefined, undefined]);
});
await t('the light of the bar belongs to the account', async () => { const now = async () => (await api('collections/users/auth-refresh', {}, token)).record.lights; assert.equal(await now(), ''); is(await api('shoegaze/lights', { on: true }, token), 200); assert.equal(await now(), 'on'); is(await api('shoegaze/lights', { on: false }, token), 200); assert.equal(await now(), 'off'); is(await api('shoegaze/lights', { on: 'yes' }, token), 400); is(await api('shoegaze/lights', { on: true }), 401); });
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
// YT: a link to a real compilation is read too (the database needs YOUTUBE=http://<the machine of youtube/server.py>:8080).
if (process.env.YT) await t('songs from YouTube: only the admin, added and taken back', async () => {
  for (const p of ['look', 'add', 'added']) { is(await api('shoegaze/' + p, {}), 401); is(await api('shoegaze/' + p, {}, hers), 403); }
  const look = (x) => api('shoegaze/look', x, token), lines = (x) => (x.match(/\d:[0-5]\d/g) || []).length;
  let r = await look({ videos: [process.env.YT] }); is(r, 200); console.log(r.videos[0].title, r.videos[0].by, lines(r.videos[0].text)); assert.ok(lines(r.videos[0].text) > 3 || r.videos[0].comments.length); assert.equal(r.videos[0].embed, true);
  r = await look({ list: process.env.YT_LIST }); is(r, 200); console.log(r.name, r.videos.length, r.gone, JSON.stringify(r.videos.slice(0, 2)));
  console.log('length', r.videos[0].len); assert.ok(r.videos[0].len > 3000);
  for (const x of [{ list: 'PLgonegonegonegone' }, { videos: ['?'] }, { videos: ['aaaaaaaaaaa'] }, {}]) { const y = await look(x); is(y, 400); console.log(y.message); }
  const row = (song, title, at) => ({ song, artist: 'Sun Chair', title, album: '', v: 'aaaaaaaaaaa', t: at, e: at + 100 }), A = 'aaaaaaaaa1', B = 'aaaaaaaaa2', wall = async () => api('shoegaze/wall', null, null, 'GET');
  for (const x of [{ rows: [] }, { rows: [{ ...row(A, 'x', 0), v: 'no' }] }, { rows: [row(A, '', 0)] }]) is(await api('shoegaze/add', x, token), 400);
  const all = { name: 'Mix', rows: [row(A, 'Glass', 0), row(B, '둘', 180)], lists: [{ id: 'zmix1', name: 'Mix', songs: [A, B] }] };
  is(await api('shoegaze/add', all, token), 200); is(await api('shoegaze/add', all, token), 200); r = await wall();
  assert.deepEqual(r.added, [[A, 'Sun Chair', 'Glass', '', 'aaaaaaaaaaa', 0, 100, 'zmix1'], [B, 'Sun Chair', '둘', '', 'aaaaaaaaaaa', 180, 280, 'zmix1']]);
  // Deleted, the playlist takes its songs along, but not one with a star. Brought back, they are all there.
  const ids = async () => (await wall()).added.map((x) => x[0]), put = (x) => api('shoegaze/wall', x, token);
  is(await put({ lists: { zmix1: { gone: true } } }), 200); assert.deepEqual(await ids(), []);
  is(await put({ songs: { [B]: { star: L } } }), 200); assert.deepEqual(await ids(), [B]); is(await put({ songs: { [B]: { star: '' } } }), 200);
  is(await put({ lists: { zmix2: { name: 'Other', songs: [A] } } }), 200); assert.deepEqual(await ids(), [A]); is(await put({ lists: { zmix2: { gone: true } } }), 200); assert.deepEqual(await ids(), []);
  is(await api('shoegaze/add', { ...all, lists: [] , rows: all.rows.slice(0, 1) }, token), 200); assert.deepEqual(await ids(), [A]);
  is(await put({ lists: { zmix1: { gone: false } } }), 200); assert.deepEqual((await ids()).sort(), [A, B]); r = await wall(); assert.deepEqual(r.lists.zmix1.songs, [A, B]);
  const { list } = await api('shoegaze/added', {}, token); assert.deepEqual(list.map((x) => [x.name, x.songs]), [['Mix', 1], ['Mix', 1]]);
  for (const x of list) is(await api('shoegaze/added', { takeBack: x.batch }, token), 200); r = await wall(); assert.deepEqual(r.added, []); assert.equal(r.lists.zmix1.gone, true);
  // One without an end gets it later.
  is(await api('shoegaze/add', { name: 'x', rows: [{ ...row(A, 'Long', 0), v: process.env.YT, e: 0 }], lists: [] }, token), 200); assert.equal((await wall()).added[0][6], 0);
  boss = (await api('collections/_superusers/auth-with-password', { identity: me.email, password: me.password })).token; is(await api('crons/shoegaze_lengths', null, boss), 204);
  for (let i = 0; i < 20 && !r.added?.[0]?.[6]; i++) { await pause(2); r = await wall(); } console.log('end', r.added[0][6]); assert.ok(r.added[0][6] > 3000);
});
await t('stories: only the admin writes them, everybody reads them', async () => {
  const put = (about, text, who = token) => api('shoegaze/story', { about, text }, who), read = async () => (await api('shoegaze/wall', null, null, 'GET')).stories;
  assert.ok((await read())['b/whirr'].text);
  is(await put('s/' + S, 'x', hers), 403); is(await put('s/' + S, 'x', null), 401); for (const a of ['', 'x/' + S, 's/no', 's/../x']) is(await put(a, 'x'), 400);
  const long = 'Olá, é uma história 둘.\n\n'.repeat(700); let r = await put('s/' + S, long); is(r, 200); assert.equal((await read())['s/' + S].text, long.trim());
  const at = r.story.at; r = await put('s/' + S, 'Short.'); assert.deepEqual(r.story, { text: 'Short.', at }); is(await put('s/' + S, ''), 200); assert.equal((await read())['s/' + S], undefined); is(await put('s/' + S, 'x'.repeat(20001)), 400);
});
await t('a page with a name: only what was opened, never the rest', async () => {
  const me = (x, who = hers) => api('shoegaze/me', x, who), page = (name, who) => api('shoegaze/person', { name }, who), put = (x) => api('shoegaze/mine', x, hers);
  is(await me({ name: 'sheher' }, null), 401); for (const name of ['ab', 'a b c', '<b>x', '-abc', 'x'.repeat(21), 'é'.repeat(4)]) is(await me({ name }), 400); for (const name of ['admin', 'Emerson', '@shoegaze', 'library']) is(await me({ name }), 409);
  is(await page('sheher'), 404); let r = await me({ name: '@SheHer' }); is(r, 200); assert.deepEqual([r.handle, r.stars, r.named, r.hidden], ['sheher', '', 'yes', '']);
  // For good.
  is(await me({ name: 'another' }), 403); is(await me({ name: '' }), 400); is(await me({ name: 'sheher' }), 200); is(await page('another'), 404);
  assert.equal((await api('collections/users/auth-refresh', {}, hers)).record.handle, 'sheher');
  const open = async (...x) => { const { status, cors, ...y } = await page(...x); assert.equal(status, 200, JSON.stringify(y)); return y; };
  assert.deepEqual(await open('SheHer'), { name: 'sheher', admin: false, lists: [], stars: null });
  is(await put({ lists: { abcd: { open: 'yes' } } }), 400); is(await put({ lists: { abcd: { open: true }, efgh: { name: 'Secret', songs: [S] } } }), 200);
  const own = await api('shoegaze/mine', null, hers, 'GET'); assert.deepEqual([own.lists.abcd.open, own.lists.efgh.open], [true, undefined]);
  r = await open('sheher'); assert.deepEqual(r.lists.map((x) => [x.id, x.name, x.songs]), [['abcd', 'Hers', [S]]]); assert.equal(r.stars, null);
  assert.ok(!JSON.stringify(r).includes('example.com') && !JSON.stringify(r).includes('Secret'));
  is(await me({ stars: 'x' }), 400); is(await me({ stars: true }), 200); r = await open('sheher'); const stars = Object.entries(own.songs).filter(([, x]) => x.star).map(([id]) => id).sort(); assert.ok(stars.length); assert.deepEqual([...r.stars].sort(), stars); is(await me({ stars: false }), 200); assert.equal((await open('sheher')).stars, null);
  is(await put({ lists: { abcd: { gone: true } } }), 200); assert.deepEqual((await open('sheher')).lists, []); is(await put({ lists: { abcd: { gone: false } } }), 200); is(await put({ lists: { abcd: { open: false } } }), 200); assert.deepEqual((await open('sheher')).lists, []);
  // The admin's are the site's. Two people cannot have one name, and two without one can.
  is(await me({ name: 'sheher' }, token), 409); is(await me({ name: 'emerson' }, token), 200); r = await open('emerson'); assert.equal(r.admin, true); assert.ok(r.stars.length); assert.deepEqual(r.lists, []);
  is(await api('shoegaze/wall', { lists: { late: { open: true } } }, token), 200); assert.deepEqual((await open('emerson')).lists.map((x) => x.id), ['late']); assert.equal((await api('shoegaze/wall', null, null, 'GET')).lists.late.open, true);
  is(await api('shoegaze/wall', { lists: { late: { open: false } } }, token), 200); assert.deepEqual((await open('emerson')).lists, []); assert.equal((await api('shoegaze/wall', null, null, 'GET')).lists.late.open, false);
  is(await me({ stars: false }, token), 200); assert.equal((await open('emerson')).stars, null); is(await me({ stars: true }, token), 200);
  is(await api('shoegaze/hide', { name: 'sheher', hidden: true }, hers), 403); is(await api('shoegaze/hide', { name: 'emerson', hidden: true }, token), 404); is(await api('shoegaze/hide', { name: 'sheher', hidden: true }, token), 200);
  is(await page('sheher'), 404); assert.equal((await open('sheher', token)).hidden, true); assert.equal((await open('sheher', hers)).hidden, true); is(await api('shoegaze/hide', { name: 'sheher', hidden: false }, token), 200); is(await page('sheher'), 200);
  // Down, only she sees it, and the admin cannot put it back.
  is(await me({ down: 'x' }), 400); is(await me({ down: true }), 200); is(await page('sheher'), 404); is(await page('sheher', token), 404); assert.equal((await open('sheher', hers)).hidden, true); is(await api('shoegaze/hide', { name: 'sheher', hidden: false }, token), 404); is(await me({ down: false }), 200); is(await page('sheher'), 200);
  is(await api('shoegaze/hide', { name: 'sheher', hidden: true }, token), 200); is(await me({ down: false }), 403); is(await api('shoegaze/hide', { name: 'sheher', hidden: false }, token), 200); is(await page(''), 404);
  is(await me({ name: 'the-admin' }, token), 200); is(await me({ name: 'emerson' }, token), 200);
});
await t('she can delete her account, the admin cannot', async () => { is(await api('shoegaze/leave', { password: 'x' }, hers), 400); is(await api('shoegaze/leave', { password: me.password }, token), 403); is(await api('shoegaze/leave', { password: she.password }, hers), 200); is(await api('shoegaze/mine', null, hers, 'GET'), 401); is(await api('shoegaze/person', { name: 'sheher' }), 404); });
console.log(`done: ${ok} ok, ${bad} bad`);
