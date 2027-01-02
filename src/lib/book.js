// The Yellow Book: every shoegaze band out there, as an old phone book. This lays its pages out, Book.svelte draws them.
import { artistKey, sortKey } from './catalog.js';

// Somebody wrote in it.
export const PEN = { by: 'kinoue64', note: 'forbidden until ab returns' };
export const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '#'];
export const letterOf = (key) => (/^[A-Z]/.test(key) ? key[0] : '#');
// Every letter has its own address: /book/i. What starts with no letter is in /book/other. /book is the page that tells what it is.
export const bookLink = (letter) => 'book/' + (letter === '#' ? 'other' : letter.toLowerCase());
export const letterAt = (at) => { const x = at.slice(5); return x === 'other' ? '#' : x.toUpperCase(); };
// The band that the book was opened on by chance. It has a yellow marker.
export const chance = { by: '' };
// The other bands of the world, asked for once. Not for long: without them the book opens with ours.
let world;
export const askWorld = () => (world ??= fetch('api/scene').then((r) => (r.ok ? r.json() : [])).then((x) => (Array.isArray(x) ? x : [])).catch(() => { world = undefined; return []; }));

const look = (name) => 'https://www.google.com/search?q=' + encodeURIComponent(name + ' shoegaze');
// bands: the ones that play here. missing: songs that don't play yet, for the bands that have nothing else. scene: names of all the other bands in the world (server/scene.js).
export function listings(bands, missing, scene = []) {
  const known = new Map();
  for (const a of bands) { const s = a.songs[0]; known.set(s.by, { by: s.by, name: a.name, key: s.key, href: a.n, many: a.songs.length }); }
  for (const s of missing) { const by = artistKey(s.artist); if (!known.has(by)) known.set(by, { by, name: s.name, key: s.key, out: look(s.name) }); }
  for (const name of scene) { const by = artistKey(name); if (!known.has(by)) known.set(by, { by, name, key: sortKey(name), out: look(name) }); }
  const at = (x) => LETTERS.indexOf(letterOf(x.key));
  return [...known.values()].sort((a, b) => at(a) - at(b) || a.key.localeCompare(b.key, 'en'));
}

const JOKES = [
  { dark: true, small: 'Lost a song?', big: 'Follow the White Rabbit', text: 'Day or night. No appointment.', href: 'search' },
  { thick: true, big: 'Pedals!', text: 'Fuzz. Delay. More fuzz. Shoes looked at while you wait.', href: 'art' },
  { big: 'Not in the book?', text: "Then we haven't met them yet." },
  { dark: true, big: '4 AM Records', text: 'Open when you can\'t sleep.', href: 'records' },
];
const TALL = { head: 4, ad: 6, note: 2, row: 1 };
// Pages of columns, `rows` lines high. ads: { by: { big, text, href } }, the bands that somebody has a story with.
export function pagesOf(list, ads, rows, columns) {
  const pages = []; let column = [], left = 0, letter = '', waiting = [], since = 0, joke = 0;
  const turn = () => { if (!pages.length || pages.at(-1).columns.length === columns) pages.push({ columns: [] }); column = []; pages.at(-1).columns.push(column); left = rows; };
  const put = (kind, x) => { column.push({ kind, ...x }); left -= TALL[kind]; };
  const seat = () => { while (waiting.length && left >= TALL.ad) put('ad', waiting.shift()); };
  turn();
  for (const x of list) {
    const pen = x.by === PEN.by, at = letterOf(x.key), first = at !== letter;
    if (left < (first ? TALL.head + 2 : pen ? 1 + TALL.note : 1)) turn();
    if (left === rows) seat();
    if (first) { letter = at; put('head', { letter }); }
    put('row', { x, pen });
    const page = pages.at(-1); page.first ??= x; page.last = x;
    if (pen) put('note', { text: PEN.note });
    if (ads[x.by]) waiting.push(ads[x.by]);
    if (++since === 170) { since = 0; waiting.push(JOKES[joke++ % JOKES.length]); }
    if (left > TALL.ad) seat();
  }
  while (waiting.length) { if (left < TALL.ad) turn(); seat(); }
  return pages;
}
// A story gives its last words to the ad.
export const lastWords = (text) => { const all = text.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+["”]?/g) || [text], end = all.at(-1).trim(); return end.length < 28 && all.length > 1 ? `${all.at(-2).trim()} ${end}` : end; };
