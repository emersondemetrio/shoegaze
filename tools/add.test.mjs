import test from 'node:test';
import assert from 'node:assert/strict';
import { cut, readAll, splitName, readYouTube, readTimes, readVideo } from '../src/lib/add.js';
const V = 'KxO10JSWyKI', bands = ['Whirr', 'Slowdive', 'Nothing'], known = (x) => bands.includes(x);
test('links', () => {
  assert.deepEqual(readYouTube(`https://youtu.be/${V}?si=x`), { video: V, list: '' });
  assert.deepEqual(readYouTube(`www.youtube.com/watch?v=${V}&list=PLH1OeJxcO4JbAN8pQLjO2_wFj7TzVo5Cg&index=2`), { video: V, list: 'PLH1OeJxcO4JbAN8pQLjO2_wFj7TzVo5Cg', first: 'list' });
  assert.deepEqual(readYouTube('https://music.youtube.com/playlist?list=OLAK5uy_abcdefghijklmnop'), { video: '', list: 'OLAK5uy_abcdefghijklmnop' });
  assert.equal(readYouTube('https://vimeo.com/123'), null); assert.equal(readYouTube('hello'), null);
});
test('times, in the ways people write them', () => {
  assert.deepEqual(readTimes('0:00 Whirr - Drain\n[3:45] Slowdive – Alison\n03. Nothing - Dig (1:02:03)'), [{ t: 0, artist: 'Whirr', title: 'Drain' }, { t: 225, artist: 'Slowdive', title: 'Alison' }, { t: 3723, artist: 'Nothing', title: 'Dig' }]);
  assert.deepEqual(readTimes('Whirr - Drain\n0:00 - 3:45\nSlowdive - Alison\n3:45').map((x) => [x.t, x.title]), [[0, 'Drain'], [225, 'Alison']]);
});
test('one song', () => {
  assert.deepEqual(readVideo({ v: V, title: 'Whirr - Drain (Official Video)', by: 'Graveface', len: 300, text: 'out now' }).rows, [{ v: V, t: 0, e: 300, artist: 'Whirr', title: 'Drain', sure: true }]);
  assert.deepEqual(readVideo({ v: V, title: 'Drain', by: 'Whirr - Topic', len: 300, text: '' }).rows[0], { v: V, t: 0, e: 300, artist: 'Whirr', title: 'Drain', sure: true });
  assert.equal(readVideo({ v: V, title: 'Drain', by: 'Somebody', len: 300, text: '' }).rows[0].sure, false);
});
test('a compilation', () => {
  const x = readVideo({ v: V, title: 'Shoegaze Mix [Full Album]', by: 'x', len: 900, text: '0:00 Whirr - Drain\n3:00 Slowdive - Alison\n6:00 ID\n9:00 Aa - Bb' }, known);
  assert.equal(x.kind, 'mix'); assert.equal(x.name, 'Shoegaze Mix'); assert.deepEqual(x.rows.map((r) => [r.t, r.e, r.sure]), [[0, 180, true], [180, 360, true], [360, 540, false], [540, 900, true]]);
});
test('a compilation written the other way around', () => {
  const x = readVideo({ v: V, title: 'mix', by: 'x', len: 900, text: '0:00 Drain - Whirr\n3:00 Alison - Slowdive\n6:00 Dig - Nothing' }, known);
  assert.deepEqual(x.rows.map((r) => r.artist), ['Whirr', 'Slowdive', 'Nothing']);
});
test('an album, with its list in a comment', () => {
  const x = readVideo({ v: V, title: 'Whirr - Distressor (Full Album)', by: 'x', len: 900, text: 'nice', comments: ['love 2:10', '0:00 Preface\n3:00 Leave\n6:00 Ghost'] }, known);
  assert.equal(x.kind, 'album'); assert.deepEqual(x.rows[1], { v: V, t: 180, e: 360, artist: 'Whirr', album: 'Distressor', title: 'Leave', sure: true });
});
test('a country is no part of a name', () => {
  const names = ['Candy Claws - Into the Deep Time (One Sun) (USA)', 'Féroces - Sometimes (jamais on ne nous dit ces choses-là)(France)*', 'Hussy (UK) - YLMD', 'A - B (Hong Kong)', 'A - B [USA/Japan]', 'A - B 🇯🇵', 'Slowdive - Alison (Live)', 'Ringo Deathstarr - Two Girls (Demo)'];
  assert.deepEqual(names.map((x) => splitName(x)).map((x) => `${x.artist} | ${x.title}`), ['Candy Claws | Into the Deep Time (One Sun)', 'Féroces | Sometimes (jamais on ne nous dit ces choses-là)', 'Hussy | YLMD', 'A | B', 'A | B', 'A | B', 'Slowdive | Alison (Live)', 'Ringo Deathstarr | Two Girls (Demo)']);
});
test('a mix', () => {
  assert.deepEqual(readYouTube('https://www.youtube.com/watch?v=HqEGTb9aO88&list=RDEML5h-8WX9CVq27J47fdcFuQ&start_radio=1'), { video: 'HqEGTb9aO88', list: 'RDEML5h-8WX9CVq27J47fdcFuQ', mix: true, first: 'list' });
  assert.equal(readYouTube('https://www.youtube.com/watch?v=o1e_BlD_kUw&list=OLAK5uy_lKCP2ejVKRHxKTWG4PNjA7_L31po42kPM').first, 'list');
  assert.equal(readYouTube('https://youtu.be/WSUq8bwn_FM?list=RDWSUq8bwn_FM').first, 'video');
  const v = (title, by) => ({ v: V, title, by, len: 200, text: '' });
  const x = readAll({ videos: [v('Ember', 'trauma ray'), v('Clown', 'trauma ray'), v('trauma ray - "Spectre" (Official Video)', 'Dais'), v('Glow', 'SLOW CRUSH'), v('Mellow', 'Whirr')] }, { known, have: () => undefined });
  assert.deepEqual(x.map(({ rows: [r] }) => `${r.artist} | ${r.title} | ${r.state}`), ['trauma ray | Ember | new', 'trauma ray | Clown | new', 'trauma ray | Spectre | new', 'SLOW CRUSH | Glow | check', 'Whirr | Mellow | new']);
});
test('two songs in one video', () => {
  const video = { v: V, title: 'Affliction / I Havent Forgotten About You (Original Music)', by: 'Kmac2021', len: 0, text: 'read this' }, comments = ['0:00 wow\n2:10 this part', ":00 - Affliction\n4:49 - I Haven't Forgotten About You"];
  const x = readVideo({ ...video, comments });
  assert.equal(x.kind, 'song'); assert.deepEqual(x.rows.map((r) => [r.t, r.e, r.artist, r.title, r.album]), [[0, 289, 'Kmac2021', 'Affliction', undefined], [289, undefined, 'Kmac2021', "I Haven't Forgotten About You", undefined]]);
  assert.deepEqual(readVideo({ ...video, comments: comments.slice(0, 1) }).rows.map((r) => r.title), ['Affliction / I Havent Forgotten About You']);
  const one = { ...readVideo(video), v: V };
  assert.deepEqual(cut(one, [{ t: 0, title: 'A' }, { t: 289, title: 'B' }], () => undefined).rows.map((r) => [r.t, r.e, r.title, r.state]), [[0, 289, 'A', 'new'], [289, undefined, 'B', 'new']]);
});
