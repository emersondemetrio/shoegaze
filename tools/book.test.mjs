// The Yellow Book: every band is in it once, in order, and no column is too long.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeCatalog } from '../src/lib/catalog.js';
import { PEN, lastWords, listings, pagesOf } from '../src/lib/book.js';
const m = makeCatalog(['songs', 'links', 'playlists', 'mine', 'moods', 'covers'].map((n) => JSON.parse(readFileSync(`public/data/${n}.json`)))), list = listings([...m.artists.values()], m.missing);
const SIZE = { head: 4, ad: 6, note: 2, row: 1 }, ads = { whirr: { big: 'Whirr', text: 'x' }, nothing: { big: 'Nothing', text: 'x' } };
test('every band is in the book once', () => { assert.ok(list.length > m.artists.size); assert.equal(new Set(list.map((x) => x.by)).size, list.length); assert.ok(list.every((x) => x.href || x.out)); });
for (const [rows, columns] of [[15, 1], [20, 3], [34, 3], [26, 4]]) test(`pages of ${columns} columns of ${rows} lines`, () => {
  const pages = pagesOf(list, ads, rows, columns), blocks = pages.flatMap((p) => p.columns.flat());
  assert.deepEqual(blocks.filter((b) => b.kind === 'row').map((b) => b.x.by), list.map((x) => x.by));
  for (const p of pages) { assert.ok(p.first && p.last && p.columns.length <= columns); for (const c of p.columns) assert.ok(c.reduce((n, b) => n + SIZE[b.kind], 0) <= rows); }
  assert.ok(blocks.some((b) => b.big === 'Whirr') && blocks.filter((b) => b.kind === 'note').length === 1);
});
test('the number is how many songs a band has here', () => { assert.equal(list.find((x) => x.by === PEN.by).many, 1); assert.ok(list.find((x) => x.by === 'whirr').many > 10); });
test('a story gives its last words', () => { assert.equal(lastWords("It was long.\n\nThat's how I fell in love with Whirr."), "That's how I fell in love with Whirr."); assert.equal(lastWords('One'), 'One'); });
test('the other bands of the world go in once, and ours stay ours', () => {
  const more = listings([...m.artists.values()], m.missing, ['Whirr', 'WHIRR', 'Aaa Nobody Knows', 'aaa nobody knows']);
  assert.equal(more.length, list.length + 1); assert.ok(more.find((x) => x.by === 'whirr').href); assert.ok(more.find((x) => x.name === 'Aaa Nobody Knows').out.includes('google.com/search'));
});
