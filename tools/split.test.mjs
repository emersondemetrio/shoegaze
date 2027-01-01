import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readList, songsOf, bare } from '../src/lib/split.js';
import { makeCatalog } from '../src/lib/catalog.js';

const times = (text) => readList(text).map((x) => [x.t, x.title]);
test('a list of songs is read as people write it', () => {
  assert.deepEqual(times('0:00 First\n3:45 Second one\n1:02:03 Third'), [[0, 'First'], [225, 'Second one'], [3723, 'Third']]);
  assert.deepEqual(times('01. Alpha 03:12\n02. Beta 04:00\n03. Gamma 02:10'), [[0, 'Alpha'], [192, 'Beta'], [432, 'Gamma']]);
  assert.deepEqual(times('Tracklist:\n00:00 - 1979\n05:01 - 99 Balloons (live)'), [[0, '1979'], [301, '99 Balloons (live)']]);
  assert.equal(bare('I Hate? I Hope? (full album)'), 'I Hate? I Hope?'); assert.equal(bare('Fall (Asleep)'), 'Fall (Asleep)');
});
test('the songs of an album take its place, and nothing else changes', () => {
  const files = () => ['songs', 'links', 'playlists', 'mine', 'moods'].map((n) => JSON.parse(readFileSync(`public/data/${n}.json`)));
  const id = '7ad6b7a3aa', split = { v: 'UKAdDTilUE4', songs: [{ t: 0, title: 'One' }, { t: 300, title: 'Two' }, { t: 900, title: 'Two' }] };
  const before = makeCatalog(files()), after = makeCatalog(files(), [], {}, [], { [id]: split }), whole = after.wholes.get(id);
  assert.equal(after.all.length, before.all.length + 2); assert.ok(!after.byId.has(id));
  assert.deepEqual(whole.songs.map((s) => [s.videos[0].t, s.videos[0].e, s.album]), [[0, 300, 'I Hate? I Hope?'], [300, 900, 'I Hate? I Hope?'], [900, 2888, 'I Hate? I Hope?']]);
  assert.equal(new Set(whole.songs.map((s) => s.id)).size, 3); assert.ok(whole.songs.every((s) => /^[0-9a-f]{10}$/.test(s.id) && !before.byId.has(s.id)));
  // A time that moves keeps the number, so the stars stay.
  assert.deepEqual(songsOf(before.byId.get(id), { ...split, songs: split.songs.map((x) => ({ ...x, t: x.t + 1 })) }).map((s) => s.id), whole.songs.map((s) => s.id));
  const list = (c) => c.mine.find((p) => p.n === 'kx7z').ids; assert.equal(list(after).length, list(before).length + 2); assert.equal(list(after).indexOf(whole.songs[0].id), list(before).indexOf(id));
});
test('a list copied from YouTube, with links for times', () => {
  assert.deepEqual(readList("[:00](https://www.youtube.com/watch?v=WSUq8bwn_FM) - Affliction\n[4:49](https://www.youtube.com/watch?v=WSUq8bwn_FM&t=289s) - I Haven't Forgotten About You"), [{ t: 0, title: 'Affliction' }, { t: 289, title: "I Haven't Forgotten About You" }]);
});
