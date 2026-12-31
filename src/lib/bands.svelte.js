// Where every band lives online. public/data/bands.json comes from MusicBrainz and from what Emerson adds by hand.
// Pages added here are kept in this browser at once, and in the database when the admin adds them.
import { store } from './store.js';
import { fold } from './catalog.js';
import { wall, me, said } from './wall.svelte.js';
import { need } from './join.svelte.js';

let added = {};
try { added = JSON.parse(store.get('pages')) || {}; } catch { /* start clean */ }
const mine = $state(added);
const kept = $state({ bands: {} });
let loading = null;
export const wakeBands = () => loading ||= fetch('data/bands.json', { cache: 'no-cache' }).then((r) => r.json()).then((x) => { kept.bands = x; }).catch(() => { loading = null; });

const SITES = [['youtube', /(^|\.)(youtube\.com|youtu\.be)$/], ['bandcamp', /(^|\.)bandcamp\.com$/], ['soundcloud', /(^|\.)soundcloud\.com$/], ['spotify', /(^|\.)spotify\.com$/],
  ['instagram', /(^|\.)instagram\.com$/], ['facebook', /(^|\.)facebook\.com$/], ['last.fm', /(^|\.)last\.fm$/], ['discogs', /(^|\.)discogs\.com$/]];
export function siteName(link) {
  try {
    const url = new URL(link);
    return url.protocol === 'https:' || url.protocol === 'http:' ? SITES.find(([, host]) => host.test(url.hostname))?.[0] || url.hostname.replace(/^www\./, '') : null;
  } catch { return null; }
}
const rank = (name) => { const i = SITES.findIndex(([x]) => x === name); return i < 0 ? 5.5 : i; };
export const bandOf = (key) => kept.bands[key] || {};
export const pagesOf = (key) => [...new Set([...(mine[key] || []), ...(wall.bands[key]?.pages || []), ...(bandOf(key).pages || [])])].map((url) => [siteName(url), url]).filter(([name]) => name).sort((a, b) => rank(a[0]) - rank(b[0]));
export function addPage(key, text) {
  const url = text.trim();
  if (!siteName(url) || /\s/.test(url)) return false;
  mine[key] = [...new Set([...(mine[key] || []), url])];
  store.set('pages', JSON.stringify(mine));
  return true;
}
let before = {};
try { before = JSON.parse(store.get('follows')) || {}; } catch { /* start clean */ }
const followed = $state(before);
const followedBefore = (key) => said('bands')[key]?.follow ?? (me.who === 'admin' ? bandOf(key).follow : undefined);
export const follows = (key) => followed[key] ?? followedBefore(key) ?? '';
export function toggleFollow(key) { if (!need('follow', () => { if (!follows(key)) toggleFollow(key); })) return; followed[key] = follows(key) ? '' : new Date().toISOString(); store.set('follows', JSON.stringify(followed)); }

// What differs from the database and bands.json, like unsaved() for songs. bands.json has to be here to tell.
export const bandsChanged = () => Object.keys(mine).length + Object.keys(followed).length > 0;
export const unsavedBands = () => {
  const out = {};
  if (!Object.keys(kept.bands).length) return out;
  if (me.who === 'admin') for (const [key, urls] of Object.entries(mine)) { const was = wall.bands[key]?.pages || []; if (urls.some((u) => !was.includes(u) && !bandOf(key).pages?.includes(u))) out[key] = { pages: [...new Set([...urls, ...was])] }; }
  for (const [key, when] of Object.entries(followed)) if (!when !== !followedBefore(key)) (out[key] ??= {}).follow = when;
  return out;
};
export const everyFollow = () => Object.fromEntries([...new Set([...Object.keys(kept.bands), ...Object.keys(followed)])].filter((key) => follows(key)).map((key) => [key, { follow: follows(key) }]));
export function settleBands() {
  if (!Object.keys(kept.bands).length) return;
  const open = unsavedBands();
  for (const key of Object.keys(mine)) if (!open[key]?.pages) delete mine[key];
  for (const key of Object.keys(followed)) if (open[key]?.follow === undefined) delete followed[key];
  store.set('pages', JSON.stringify(mine)); store.set('follows', JSON.stringify(followed));
}
export function dropBands() { for (const x of [mine, followed]) for (const key of Object.keys(x)) delete x[key]; store.set('pages', '{}'); store.set('follows', '{}'); }
export const bandLines = (bands) => Object.entries(bands).flatMap(([key, x]) => [...(x.pages || []).map((u) => `band ${encodeURIComponent(key)} ${u}`), ...(x.follow === undefined ? [] : [`${x.follow ? 'follow' : 'unfollow'} ${encodeURIComponent(key)}`])]);

// Every record: the ones our songs are on, and the albums and EPs that MusicBrainz knows.
const plain = (title) => fold(title.replace(/\s*[([].*?[)\]]/g, '').replace(/\s+-?\s*(ep|single|lp)$/i, '')) || fold(title);
export function recordsOf(band) {
  const by = new Map(), known = bandOf(band.songs[0].by).records || [];
  for (const [title, kind, year] of known) if (!by.has(plain(title))) by.set(plain(title), { title, kind, year, songs: [] });
  for (const s of band.songs) {
    if (!s.album) continue;
    const k = plain(s.album);
    if (!by.has(k)) by.set(k, { title: s.album, kind: '', year: s.year ? String(s.year) : '', songs: [] });
    by.get(k).songs.push(s);
  }
  return [...by.values()].filter((r) => r.songs.length || r.kind !== 'Single').sort((a, b) => (a.year || '9').localeCompare(b.year || '9'));
}

// Where they are from, and since when.
export function aboutBand(key) {
  const x = bandOf(key), years = x.from && x.to ? (x.from === x.to ? x.from : `${x.from} to ${x.to}`) : x.from ? `since ${x.from}` : x.to ? `until ${x.to}` : x.over ? 'split up' : '';
  const text = [x.place, years].filter(Boolean).join(', ');
  return text && text[0].toUpperCase() + text.slice(1);
}
// Their pages: [site, link, look]. The four that matter are always there. With `look` it is a search, because nobody saved the page yet.
export function homesOfBand(band) {
  const pages = pagesOf(band.songs[0].by), a = encodeURIComponent(band.name), has = (site) => pages.some(([name]) => name === site);
  const look = [['bandcamp', `https://bandcamp.com/search?q=${a}&item_type=b`], ['youtube', `https://www.youtube.com/results?search_query=${encodeURIComponent(band.name + ' shoegaze')}`], ['spotify', `https://open.spotify.com/search/${a}/artists`],
    ['instagram', `https://www.google.com/search?q=${encodeURIComponent(`${band.name} shoegaze band instagram`)}`]].filter(([site]) => !has(site)).map(([site, url]) => [site, url, true]);
  return [...pages.slice(0, 7), ...look];
}
