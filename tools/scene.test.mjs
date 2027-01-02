// Which lines of the copy of MusicBrainz are a shoegaze band.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bandOf } from './scene.mjs';
const line = (x) => JSON.stringify(x), yes = [{ name: 'shoegaze', count: 2 }];
test('a band, and the band of a record', () => {
  assert.equal(bandOf(line({ name: 'Slowdive', tags: yes })), 'Slowdive');
  assert.equal(bandOf(line({ name: 'Alcest', genres: [{ name: 'blackgaze', count: 1 }] })), 'Alcest');
  assert.equal(bandOf(line({ title: 'Souvlaki', tags: yes, 'artist-credit': [{ artist: { name: 'Slowdive' } }] })), 'Slowdive');
});
test('not a band', () => {
  assert.equal(bandOf(line({ name: 'Oasis', tags: [{ name: 'shoegaze', count: 0 }] })), null);
  assert.equal(bandOf(line({ name: 'Stargaze', tags: [{ name: 'folk', count: 3 }] })), null);
  assert.equal(bandOf(line({ title: 'A Mix', tags: yes, 'artist-credit': [{ artist: { name: 'Various Artists' } }] })), null);
  assert.equal(bandOf(line({ title: 'A Split', tags: yes, 'artist-credit': [{ artist: { name: 'A' } }, { artist: { name: 'B' } }] })), null);
});
