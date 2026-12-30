// Finds album, year and links for each song, in MusicBrainz and Apple's search. No key needed.
// Results go to public/data/links.json. What Emerson writes in songs.json always wins over this file.
import { load, save, plain, siteOf } from './lib.mjs';

const MINUTES = Number(process.env.MINUTES || 100);
const RETRY_DAYS = 30;
const today = new Date().toISOString().slice(0, 10);
const stop = Date.now() + MINUTES * 60000;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const last = {};
async function get(name, gap, url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    await wait(Math.max(0, (last[name] || 0) + gap - Date.now()));
    last[name] = Date.now();
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'shoegaze/1.0 (https://github.com/emersondemetrio/shoegaze.io)', Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
      if (res.ok) return await res.json();
      if (res.status === 404) return {};
      console.log(`${name}: ${res.status}`);
    } catch (error) { console.log(`${name}: ${error.message}`); }
    await wait(5000 * (attempt + 1));
  }
  return null;
}
const brainz = (path) => get('musicbrainz', 1100, `https://musicbrainz.org/ws/2/${path}${path.includes('?') ? '&' : '?'}fmt=json`);
const quote = (text) => '"' + text.replace(/["\\]/g, ' ') + '"';
const title = (text) => plain(text.replace(/\s*[([].*?[)\]]/g, '')) || plain(text);
const KEEP = new Set(['bandcamp', 'soundcloud', 'spotify', 'apple', 'discogs', 'archive', 'youtube']);
const pick = (relations = []) => {
  const links = {};
  for (const r of relations) {
    const site = !r.ended && r.url && siteOf(r.url.resource);
    if (KEEP.has(site)) links[site] ??= r.url.resource;
  }
  return links;
};
const artists = new Map();

async function fromBrainz(song) {
  const found = await brainz(`recording?limit=10&query=${encodeURIComponent(`recording:${quote(song.title)} AND artist:${quote(song.artist)}`)}`);
  if (!found) return null;
  const hit = (found.recordings || []).find((r) => title(r.title) === title(song.title) && r['artist-credit']?.some((a) => plain(a.name) === plain(song.artist) || plain(a.artist.name) === plain(song.artist)));
  if (!hit) return {};
  const kind = (r) => (r['release-group']?.['secondary-types']?.length ? 2 : r['release-group']?.['primary-type'] === 'Single' ? 1 : 0);
  const release = (hit.releases || []).sort((a, b) => kind(a) - kind(b) || (a.date || '9').localeCompare(b.date || '9'))[0];
  const credit = hit['artist-credit'].find((a) => plain(a.name) === plain(song.artist) || plain(a.artist.name) === plain(song.artist)).artist;
  if (!artists.has(credit.id)) artists.set(credit.id, pick((await brainz(`artist/${credit.id}?inc=url-rels`))?.relations));
  const out = { artistLinks: artists.get(credit.id), musicbrainz: `https://musicbrainz.org/recording/${hit.id}` };
  if (release) {
    out.album = release.title;
    if (release.date) out.year = Number(release.date.slice(0, 4));
    out.links = pick((await brainz(`release/${release.id}?inc=url-rels`))?.relations);
  }
  return out;
}

async function fromApple(song) {
  const found = await get('apple', 3300, `https://itunes.apple.com/search?media=music&entity=song&limit=10&term=${encodeURIComponent(`${song.artist} ${song.title}`)}`);
  if (!found) return null;
  const hit = (found.results || []).find((r) => plain(r.artistName) === plain(song.artist) && title(r.trackName) === title(song.title));
  if (!hit) return {};
  return { album: hit.collectionName?.replace(/ - (Single|EP)$/, ''), year: Number(hit.releaseDate?.slice(0, 4)) || undefined, links: { apple: hit.trackViewUrl.replace(/[?&]uo=\d+/, '') } };
}

const [{ songs }, links] = [await load('songs'), await load('links')];
const old = new Date(Date.now() - RETRY_DAYS * 86400000).toISOString().slice(0, 10);
const complete = (x) => x.album && (x.links?.bandcamp || x.artistLinks?.bandcamp);
const todo = songs.filter((s) => s.artist && (!links[s.id] || (!complete(links[s.id]) && links[s.id].checked < old)))
  .sort((a, b) => Boolean(b.loved) - Boolean(a.loved) || Boolean(links[a.id]) - Boolean(links[b.id]));
let done = 0;
for (const song of todo) {
  if (Date.now() > stop) break;
  const a = await fromBrainz(song), b = await fromApple(song);
  if (!a && !b) continue; // both are down, so try again next time
  const was = links[song.id] || {};
  links[song.id] = {
    album: was.album || a?.album || b?.album, year: was.year || a?.year || b?.year,
    links: { ...b?.links, ...a?.links, ...was.links }, artistLinks: { ...a?.artistLinks, ...was.artistLinks },
    musicbrainz: was.musicbrainz || a?.musicbrainz, checked: today,
  };
  done++;
}
await save('links', links);
const all = songs.map((s) => links[s.id]).filter(Boolean);
const count = (test) => all.filter(test).length;
const has = (site) => count((x) => x.links?.[site] || x.artistLinks?.[site]);
console.log(`Checked ${done} songs. ${todo.length - done} still to do.`);
console.log(`Of ${songs.length} songs: ${count((x) => x.album)} have an album, ${has('bandcamp')} Bandcamp, ${has('soundcloud')} SoundCloud, ${has('spotify')} Spotify, ${has('apple')} Apple.`);
