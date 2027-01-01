// Turns the data files into songs and lists. No page code in here.
import { songsOf } from './split.js';
const read = (name) => fetch(`data/${name}.json`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });

export const sortKey = (artist) => artist.replace(/^the\s+/i, '').replace(/^[^\p{L}\p{N}]+/u, '').normalize('NFKD').replace(/\p{M}/gu, '').toUpperCase();

// For matching text: no case, no accents, one space between words.
export const fold = (text) => String(text ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// The same band written in two ways ("Lazy Room", "LAZYROOM") is one artist.
// So are these. A number like "Mira (2)" in a tracklist is mostly another band with the same name, so only the ones Emerson knows are here.
export const SAME = { thewhisperer2: 'thewhisperer', thebilindabutchers: 'bilindabutchers', depreciationguild: 'thedepreciationguild', thefleetingjoys: 'fleetingjoys' };
export const artistKey = (artist) => { const key = fold(artist).replaceAll(' ', '') || artist; return SAME[key] || key; };

// A band's name is no good in a link: long, and all percent signs outside of English. Six letters and numbers made from it are.
export function tiny(text) {
  let h = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(text)) h = ((h ^ BigInt(byte)) * 0x100000001b3n) & 0xffffffffffffffffn;
  return ((h ^ (h >> 32n)) % 36n ** 6n).toString(36).padStart(6, '0');
}

export const songLink = (song) => 's/' + song.id;
export const bandLink = (song) => song.band;

// Only songs that can play are shown. The rest stays in the data files until it gets a video.
// `dead` holds videos that YouTube refused on this device in the last days.
// `out` holds the ids of songs that were taken out on this device.
// `links` holds YouTube links pasted on this device: { songId: { v, t } }.
export async function loadCatalog(dead, links_ = {}, out = [], splits = {}, added = []) {
  return makeCatalog(await Promise.all([...['songs', 'links', 'playlists', 'mine', 'moods'].map(read), read('covers').catch(() => undefined)]), dead, links_, out, splits, added);
}
// The newest link first, and its songs in their own order.
function latestOf(fresh) {
  const links = new Map();
  for (const { id, from } of fresh) { const some = links.get(from) || []; links.delete(from); links.set(from, [...some, id]); }
  return [...links.values()].reverse().flat();
}
// The server makes one too, for the previews of links (server/preview.js).
export function makeCatalog([data, links, volumes, mine, moods, covers], dead = [], links_ = {}, out = [], splits = {}, added = []) {
  // Songs from YouTube links: [song, band, title, album, video, from, to, the playlists it came with]. One that is here already gets the video as a spare.
  const fresh = []; // the ones that were not here before: { id, from: the link it came with }, the oldest first
  if (added.length) {
    const known = new Map(data.songs.map((s) => [s.id, s]));
    for (const [id, artist, title, album, v, t, e, lists] of added) {
      let s = known.get(id);
      if (!s) { s = { id, artist, title, ...(album && { album }), ...(lists && { came: lists.split(' ') }), videos: [] }; known.set(id, s); data.songs.push(s); fresh.push({ id, from: lists || v }); }
      s.videos ??= [];
      if (!s.videos.some((x) => x.v === v && x.t === t)) s.videos.push({ v, t, ...(e && { e }) });
    }
  }
  // Taken out on this device, and maybe not in the data yet.
  const gone = data.songs.filter((s) => out.includes(s.id));
  data.songs = data.songs.filter((s) => !out.includes(s.id));
  const blocked = new Set([...dead, ...volumes.playlists.flatMap((p) => p.videos.filter((v) => v.blocked).map((v) => v.v))]);
  // moods.json is a first guess, picked by hand from titles and bands.
  const guesses = new Map();
  for (const [mood, ids] of Object.entries(moods)) for (const id of ids) guesses.set(id, [...(guesses.get(id) || []), mood]);
  // The colors of the record a song is on, from tools/covers.mjs.
  for (const s of data.songs) s.cover = covers?.sets[covers.of[s.id]];
  const turn = new Map([...guesses.keys()].map((id, i) => [id, i]));
  for (const s of data.songs) { s.saved = [...(s.videos || [])]; s.guess = guesses.get(s.id) || []; s.turn = turn.get(s.id) ?? -1; }
  for (const s of data.songs) if (links_[s.id]) s.videos = [links_[s.id], ...(s.videos || [])];
  // YouTube first, then SoundCloud, then Bandcamp.
  for (const s of data.songs) {
    const sound = s.links?.soundcloud, camp = s.embed?.match(/track=(\d+)/)?.[1];
    if (/^https:\/\/(www\.|m\.)?soundcloud\.com\/[^/]+\/[^/]+/.test(sound || '')) (s.videos ??= []).push({ v: 'soundcloud ' + sound, on: 'soundcloud', link: sound, t: 0 });
    if (camp) (s.videos ??= []).push({ v: 'bandcamp ' + camp, on: 'bandcamp', link: camp, t: 0 });
  }
  // An album in one video gives way to its songs, everywhere it is. `wholes` keeps it: { id: the album, with its split and its songs }.
  const wholes = new Map();
  data.songs = data.songs.flatMap((s) => {
    const split = splits[s.id], songs = split ? songsOf(s, split) : [];
    if (songs.length < 2) return [s];
    wholes.set(s.id, { ...s, name: s.artist.replace(/\s+\(\d+\)$/, ''), split, songs });
    return songs;
  });
  const expand = (ids) => ids.flatMap((id) => wholes.get(id)?.songs.map((s) => s.id) || [id]);
  const plays = (s) => s.videos?.some((x) => !blocked.has(x.v));
  const byId = new Map(data.songs.filter(plays).map((s) => {
    const more = links[s.id] || {}, key = sortKey(s.artist);
    return [s.id, {
      ...s, key, letter: /^[A-Z]/.test(key) ? key[0] : '#', name: s.artist.replace(/\s+\(\d+\)$/, ''),
      album: s.album || more.album, year: s.year || (s.album ? undefined : more.year),
      links: { ...more.links, ...s.links }, artistLinks: more.artistLinks || {}, videos: s.videos || [],
    }];
  }));
  const all = [...byId.values()].sort((a, b) => (a.letter === '#') - (b.letter === '#') || a.key.localeCompare(b.key, 'en'));
  const artists = new Map();
  for (const s of all) {
    s.by = artistKey(s.artist);
    s.text = ` ${fold(`${s.name} ${s.title} ${s.album || ''}`)}`;
    if (!artists.has(s.by)) artists.set(s.by, { n: 'a/' + tiny(s.by), was: 'artist/' + s.by, name: s.name, artist: true, videos: [], songs: [] });
    artists.get(s.by).songs.push(s);
    s.band = artists.get(s.by).n;
  }
  // A band is in the colors of the record that most of its songs are on. So are its songs that have no colors of their own.
  for (const { songs } of artists.values()) {
    const many = new Map();
    for (const { cover } of songs) if (cover) many.set(cover, (many.get(cover) || 0) + 1);
    const most = [...many].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (most) for (const s of songs) { s.bandCover = most; s.cover ??= most; }
  }
  const list = (p) => ({ ...p, n: p.id || String(p.n), was: p.id && p.n, ids: expand(p.songs), songs: expand(p.songs).map((id) => byId.get(id)).filter(Boolean) });
  const full = (l) => l.songs.length;
  const name = (s) => s.artist.replace(/\s+\(\d+\)$/, '');
  const missing = data.songs.filter((s) => !plays(s) && s.title !== 'title unknown').map((s) => ({ ...s, name: name(s), key: sortKey(s.artist) })).sort((a, b) => a.key.localeCompare(b.key, 'en'));
  return { all, missing, byId, artists, volumes: volumes.playlists.map(list).filter(full), mine: mine.map(list).filter(full), blocked, gone, wholes, expand, latest: latestOf(fresh).flatMap((id) => expand([id])).map((id) => byId.get(id)).filter(Boolean) };
}
