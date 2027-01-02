// Every kind of page has its own title, text and picture. The pictures are really painted, so one that breaks is seen here and not on WhatsApp.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { previews } from '../server/preview.js';

const root = join(import.meta.dirname, '..', 'public'), S = 'f85a59181b', NEW = 'aaaaaaaaa1', note = 'The last time, this was the song. ' + 'word '.repeat(80);
const wall = { ready: true, songs: { [S]: { star: '2027-01-01', grade: 10 } }, bands: {}, lists: { late1: { name: 'Late Night', songs: [S] } }, added: [[NEW, 'Sun Chair', 'Glass', '', 'aaaaaaaaaaa', 0, 100]], stories: { ['s/' + S]: { text: note }, 'b/whirr': { text: 'Ten years.\n\nOr more.' } } };
const people = { luna: { name: 'luna', admin: false, lists: [{ id: 'abcd', name: 'Bus', songs: [S] }], stars: [S] }, quiet: { name: 'quiet', admin: false, lists: [], stars: null }, emerson: { name: 'emerson', admin: true, lists: [], stars: [S] } };
const db = createServer(async (req, res) => {
  let text = ''; for await (const x of req) text += x;
  const say = (code, x) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(x));
  if (req.url.endsWith('/wall')) return say(200, wall);
  const who = people[JSON.parse(text).name]; return who ? say(200, who) : say(404, {});
});
await new Promise((r) => { db.listen(0, r); });
const about = previews(root, readFileSync(join(root, '..', 'index.html'), 'utf8'), `http://localhost:${db.address().port}`);
after(() => db.close());
const look = async (at) => { const h = await about.html(at), get = (x) => h.match(new RegExp(`property="og:${x}" content="([^"]*)"`))?.[1]; return { title: get('title'), text: get('description'), image: get('image') }; };

const KINDS = { ['s/' + S]: 'Springtime by Rumskib', ['s/' + NEW]: 'Glass by Sun Chair', 'a/t6gbk1': 'Whirr', 90: null, '2e7q': null, late1: 'Late Night', favorites: 'Favorites', best: 'Best Songs', 'just-added': 'Just Added', ['like/' + S]: 'Like Springtime',
  book: 'The Yellow Book', 'book/i': 'I in the Yellow Book', changelog: 'Changelog', 'book/other': 'The Yellow Book', hazy: 'Hazy', dreamy: 'Dreamy', electronic: 'Electronic', all: 'All Songs', bands: 'Bands', compilations: 'Compilations', library: 'Playlists', records: 'Records', search: 'Search', about: 'About', art: 'Shoegaze yourself', '@luna': '@luna', luna: '@luna', '@luna/abcd': 'Bus by @luna', '@quiet': '@quiet', '@emerson': '@emerson' };
for (const [at, title] of Object.entries(KINDS)) test(`the preview of /${at}`, async () => {
  assert.ok(about.isPage(at), 'is a page');
  const x = await look(at); if (title) assert.equal(x.title, title); assert.notEqual(x.title, 'Shoegaze'); assert.ok(x.text.length > 3);
  // The picture is asked for at the address that the page gives.
  const picture = await about.picture(decodeURIComponent(new URL(x.image).pathname.replace('/card/', '').replace(/\.jpg$/, '')));
  assert.ok(picture?.length > 20000, 'has a picture'); assert.deepEqual([...picture.subarray(0, 2)], [0xff, 0xd8]);
});
test('a liner note is the text of the preview', async () => {
  const { text } = await look('s/' + S); assert.ok(text.startsWith('The last time, this was the song.') && text.endsWith('…') && text.length < 225, text);
  assert.equal((await look('a/t6gbk1')).text, 'Ten years. Or more.');
});
test('an unknown page has the preview of home', async () => { assert.equal((await look('nobody1')).title, 'Shoegaze'); assert.ok((await about.picture('home')).length > 1000); });
