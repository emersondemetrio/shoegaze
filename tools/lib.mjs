import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const file = (name) => new URL(`../data/${name}.json`, import.meta.url);
export const load = async (name) => JSON.parse(await readFile(file(name), 'utf8'));
export const save = (name, data) => writeFile(file(name), JSON.stringify(data, null, 1) + '\n');

const TIME = /(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)(?!\d)/;
export const seconds = (h, m, s) => Number(h || 0) * 3600 + Number(m) * 60 + Number(s);

export function splitName(text) {
  const clean = text.replace(/^\s*\d{1,3}\s*[.)]\s*/, '').replace(/^[\s\-–|:([\]]+|[\s\-–|:([]+$/g, '').trim();
  const cut = clean.match(/^(.+?)\s+[-–]\s+(.+)$/) || clean.match(/^(.+?)[-–]\s+(.+)$/);
  return cut ? { artist: cut[1].trim(), title: cut[2].trim() } : { artist: '', title: clean };
}

// Reads "12. Artist - Title 3:45", "3:45 Artist - Title", or a name with its time on the next line.
export function parseTracks(description, duration) {
  const tracks = [];
  let previous = '';
  for (const raw of description.split('\n')) {
    const line = raw.trim();
    const time = line.match(TIME);
    if (time) {
      const rest = (line.slice(0, time.index) + ' ' + line.slice(time.index + time[0].length)).replace(/[()[\]]\s*[()[\]]/g, '').trim();
      const { artist, title } = splitName(rest || previous);
      if (title) tracks.push({ t: seconds(time[1], time[2], time[3]), artist, title });
      previous = '';
    } else if (line) previous = line;
  }
  tracks.sort((a, b) => a.t - b.t);
  // One stray time in a text is a mention. A tracklist has several.
  if (tracks.length < 3) return [];
  return tracks.map((x, i) => ({ t: x.t, e: tracks[i + 1]?.t ?? duration, artist: x.artist, title: x.title }));
}

export function isoSeconds(iso) {
  const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  return m ? Number(m[1] || 0) * 86400 + seconds(m[2], m[3] || 0, m[4] || 0) : 0;
}

export const plain = (text) => String(text ?? '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
// The same artist and title always give the same id, wherever the song was found.
export const songId = (artist, title) => createHash('sha1').update(`${plain(artist) || artist}|${plain(title) || title}`).digest('hex').slice(0, 10);

const SITES = [['bandcamp', /(^|\.)bandcamp\.com$/], ['soundcloud', /(^|\.)soundcloud\.com$/], ['youtube', /(^|\.)(youtube\.com|youtu\.be)$/],
  ['spotify', /(^|\.)spotify\.com$/], ['apple', /(^|\.)(music|itunes)\.apple\.com$/], ['discogs', /(^|\.)discogs\.com$/], ['archive', /(^|\.)archive\.org$/]];
export function siteOf(link) {
  try {
    const url = new URL(link);
    if (!/^https?:$/.test(url.protocol)) return null;
    return SITES.find(([, host]) => host.test(url.hostname))?.[0] || url.hostname.replace(/^www\./, '');
  } catch { return null; }
}

// Adds a song, or adds what is new to the one we have. It never removes and never overwrites.
export function remember(songs, found, today) {
  const id = songId(found.artist, found.title);
  let song = songs.find((s) => s.id === id);
  if (!song) songs.push(song = { id, artist: found.artist, title: found.title, added: today });
  for (const field of ['album', 'year', 'note', 'embed']) if (found[field] && !song[field]) song[field] = found[field];
  for (const [site, url] of Object.entries(found.links || {})) {
    song.links ??= {};
    let name = site;
    for (let n = 2; song.links[name] && song.links[name] !== url; n++) name = `${site} ${n}`;
    song.links[name] = url;
  }
  if (found.video) {
    song.videos ??= [];
    const old = song.videos.find((x) => x.v === found.video.v && x.t === found.video.t);
    if (old) Object.assign(old, found.video); else song.videos.push(found.video);
  }
  return song;
}
