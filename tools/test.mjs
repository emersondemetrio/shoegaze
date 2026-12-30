import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTracks, isoSeconds, splitName, remember, siteOf, songId, parseLine, takeOut, bringBack } from './lib.mjs';

test('name, then time', () => {
  const r = parseTracks('hello\n1. A - One 0:00\n10.B/C - Two (x) 4:47\n11. D - Three 1:03:40\nbye', 4000);
  assert.deepEqual(r, [{ t: 0, e: 287, artist: 'A', title: 'One' }, { t: 287, e: 3820, artist: 'B/C', title: 'Two (x)' }, { t: 3820, e: 4000, artist: 'D', title: 'Three' }]);
});
test('time first, and time on its own line', () => {
  assert.equal(parseTracks('0:00 A - One\n[4:00] B - Two\n(8:00) C - Three', 900)[1].title, 'Two');
  assert.equal(parseTracks('1. A - One\n0:00\n2. B - Two\n4:00\n3. C - Three\n8:00', 900)[2].artist, 'C');
});
test('no tracklist', () => assert.deepEqual(parseTracks('my favourite part is 3:20', 900), []));
test('numbers in names survive', () => assert.equal(splitName("37.Arc Tracer - Thames Valley '69").title, "Thames Valley '69"));
test('duration', () => assert.equal(isoSeconds('PT7H14S'), 25214));
test('the same song found twice is one song, with both places', () => {
  const songs = [];
  remember(songs, { artist: 'Vera Slö', title: 'Astratta', video: { v: 'a', t: 0 } }, 'd');
  remember(songs, { artist: 'vera slö', title: 'Astratta!', album: 'X', links: { bandcamp: 'https://a.bandcamp.com/1' }, video: { v: 'b', t: 5 } }, 'd');
  remember(songs, { artist: 'Vera Slö', title: 'Astratta', album: 'Y', links: { bandcamp: 'https://a.bandcamp.com/2' } }, 'd');
  assert.equal(songs.length, 1);
  assert.equal(songs[0].videos.length, 2);
  assert.equal(songs[0].album, 'X');
  assert.deepEqual(Object.keys(songs[0].links), ['bandcamp', 'bandcamp 2']);
});
test('other alphabets get their own ids', () => assert.notEqual(songId('Pine', '아름다워요'), songId('Pine', '梦甘醒')));
test('sites', () => { assert.equal(siteOf('https://x.bandcamp.com/track/y'), 'bandcamp'); assert.equal(siteOf('javascript:alert(1)'), null); assert.equal(siteOf('https://bandcamp.com.evil.io/'), 'bandcamp.com.evil.io'); });
test('compilation lines', () => {
  assert.deepEqual(parseLine('38.2:54 - Scarlet (Trimmed from video - Copyright)'), { n: 38, artist: '2:54', title: 'Scarlet', t: null, cut: true });
  assert.deepEqual(parseLine('4. Glare - Do Not Enter 04:05'), { n: 4, artist: 'Glare', title: 'Do Not Enter', t: 245, cut: false });
  assert.equal(parseLine('25.Starcleaner - In Exchange 1:42:10 (Trimmed from video - Copyright)').t, null);
  assert.equal(parseLine('28.川秋沙 Goosander -新娘茶 Blessings 1:49:49').title, '新娘茶 Blessings');
  assert.equal(parseLine('31.Tied To the Branches- Walls 1:45:44').artist, 'Tied To the Branches');
});
test('not shoegaze: out with everything it had, and back again', () => {
  const songs = [{ id: 'a', title: 'A' }, { id: 'b', title: 'B', loved: 'x', videos: [{ v: 'v', t: 1 }] }], removed = [], b = structuredClone(songs[1]);
  assert.equal(takeOut(songs, removed, 'nope', 'd'), null);
  takeOut(songs, removed, 'b', 'd');
  assert.deepEqual([songs.length, removed], [1, [{ ...b, removed: 'd' }]]);
  bringBack(songs, removed, 'b');
  assert.deepEqual([songs[1], removed], [b, []]);
});
