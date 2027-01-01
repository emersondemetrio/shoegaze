// Reads what a YouTube link brings: one song, a compilation, a whole album, or a playlist of those. No page code in here.
// The server reads YouTube (youtube/server.py) and sends { name, videos: [{ v, title, by, len, text, comments, embed }] }. Here it becomes songs to look at before they are saved.
import { artistKey, fold } from './catalog.js';
import { tidy } from './split.js';

const TIME = /(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)(?!\d)/, NOISE = /\s*[([][^)\]]*\b(?:official|video|audio|lyrics?|visuali[sz]er|hd|hq|4k|remaster(?:ed)?|full|album|ep|lp|stream(?:ing)?|premiere|mv|m\/v|shoegaze|dream ?pop|vinyl|live session|original (?:music|song))\b[^)\]]*[)\]]/gi;
const trim = (t) => t.replace(/^[\s\-–—|~:.,•·]+|[\s\-–—|~:,•·]+$/g, '').replace(/\s+/g, ' ').trim();
// "https://youtu.be/ID?list=..." and all the other ways to write it. first: what it is when it has a video and a playlist. The other one is offered.
export function readYouTube(text) {
  let url;
  try { url = new URL(/^https?:/i.test(text.trim()) ? text.trim() : 'https://' + text.trim()); } catch { return null; }
  if (!/(^|\.)(youtube\.com|youtu\.be)$/.test(url.hostname)) return null;
  const v = (url.hostname.endsWith('youtu.be') ? url.pathname.slice(1) : url.searchParams.get('v') || /^\/(?:shorts|live|embed)\/([^/]+)/.exec(url.pathname)?.[1] || '').slice(0, 11), list = url.searchParams.get('list') || '';
  const video = /^[\w-]{11}$/.test(v) ? v : '', real = /^(PL|OLAK|UU|FL|RD)[\w-]{10,}$/.test(list) ? list : '';
  // A link out of a playlist or a record has both. It is the whole one, except for a mix: those never end, and a link keeps them when you share one video.
  const mix = real.startsWith('RD') && !!video, alone = !real || (mix && !real.startsWith('RDEM') && !url.searchParams.has('start_radio'));
  return video || real ? { video, list: real, ...(mix && { mix }), ...(video && real && { first: alone ? 'video' : 'list' }) } : null;
}
// Some lists say where a band is from: "Band - Song (Japan)". That is no part of the name.
const COUNTRY = new Set(['usa', 'us', 'u s a', 'u s', 'uk', 'u k', 'england', 'scotland', 'wales', 'northern ireland', 'korea', 'czech republic', 'turkey', 'hong kong', 'macau', 'holland', 'the netherlands', 'brasil', 'españa', 'ivory coast', 'bosnia', 'macedonia', 'burma']);
try { const say = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' }), A = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']; for (const a of A) for (const b of A) { const x = say.of(a + b); if (x) COUNTRY.add(x.toLowerCase()); } } catch { /* an old browser knows only the ones above */ }
const noCountry = (text) => text.replace(/\p{RI}\p{RI}/gu, ' ').replace(/\s*[([]([^()[\]]{2,40})[)\]]\s*\**\s*$/u, (all, x) => (x.split(/\s*[/,&]\s*/).every((y) => COUNTRY.has(y.replace(/\./g, ' ').trim().toLowerCase())) ? '' : all));
export function splitName(text) {
  const clean = trim(text.replace(/^\s*\d{1,3}\s*[.)\]]\s*/, ''));
  const cut = clean.match(/^(.+?)\s+[-–—|~]\s+(.+)$/) || clean.match(/^(.+?)[-–—]\s+(.+)$/) || clean.match(/^(.+?)\s[-–—](.+)$/);
  const unquote = (t) => t.replace(/^["“”'‘](.+)["“”'’]$/, '$1');
  return cut ? { artist: trim(noCountry(cut[1])), title: unquote(trim(noCountry(cut[2]))) } : { artist: '', title: trim(noCountry(clean)) };
}
// "12. Band - Song 3:45", "[3:45] Band - Song", or the name with its time on the next line. Less than three times is no list.
export function readTimes(text) {
  const out = [];
  let before = '';
  for (const raw of tidy(text).split('\n')) {
    const line = raw.trim(), time = line.match(TIME);
    if (time) {
      const rest = trim((line.slice(0, time.index) + ' ' + line.slice(time.index + time[0].length)).replace(TIME, ' ').replace(/[([]\s*[-–]?\s*[)\]]/g, ' '));
      const name = /[\p{L}\p{N}]/u.test(rest.replace(/^\d{1,3}[.)]?$/, '')) ? rest : before;
      if (name) out.push({ t: Number(time[1] || 0) * 3600 + Number(time[2]) * 60 + Number(time[3]), ...splitName(name) });
      before = '';
    } else if (line) before = line;
  }
  out.sort((a, b) => a.t - b.t);
  return out.filter((x, i) => !i || x.t !== out[i - 1].t);
}
const clean = (title) => trim(title.replace(NOISE, ' ')) || title;

// One video as songs. kind: 'song', 'mix' (many bands) or 'album' (one band). known(name): whether the site has a band of that name.
export function readVideo(video, known = () => false) {
  // Two songs are a list too, when it starts at 0:00 and the title of the video has one of the names.
  const two = (x) => x.length === 2 && !x[0].t && x.some((y) => fold(y.title) && ` ${fold(video.title)} `.includes(` ${fold(y.title)} `));
  const real = (x) => (x.length > 2 || two(x)) && x.at(-1).t < (video.len || Infinity), lists = [video.text, ...(video.comments || [])].map(readTimes).filter(real);
  // The description first. A comment only when it has none, and then the longest one.
  const times = real(readTimes(video.text)) ? lists[0] : lists.sort((a, b) => b.length - a.length)[0];
  const name = splitName(clean(video.title)), channel = trim((video.by || '').replace(/\s+-\s+Topic$|\s*(?:VEVO|Official)$/i, ''));
  if (!times) {
    // YouTube's own music channels have the band as the channel and only the song as the title.
    const topic = / - Topic$/.test(video.by || ''), artist = topic ? channel : name.artist || channel, title = topic ? clean(video.title) : name.title;
    return { kind: 'song', name: clean(video.title), rows: [{ v: video.v, t: 0, ...(video.len && { e: video.len }), artist, title, sure: topic || !!name.artist, ...(video.album && { album: video.album }) }] };
  }
  const both = times.filter((x) => x.artist).length, mix = both >= times.length * 0.6;
  // "Song - Band" in the whole list: the names on the right are the ones we know.
  const left = times.filter((x) => x.artist && known(x.artist)).length, right = times.filter((x) => x.artist && known(x.title)).length, turned = mix && right > left + 1;
  const rows = times.map((x, i) => {
    const row = { v: video.v, t: x.t, e: times[i + 1]?.t ?? (video.len || undefined) };
    if (!mix) return { ...row, artist: name.artist || channel, album: name.artist ? name.title : clean(video.title), title: x.artist ? `${x.artist} - ${x.title}` : x.title, sure: !!name.artist };
    const [artist, title] = turned ? [x.title, x.artist] : [x.artist, x.title];
    return { ...row, artist, title, sure: !!artist && !(!known(artist) && known(title)) };
  });
  // Two songs are not a record.
  if (rows.length === 2) return { kind: 'song', name: clean(video.title), rows: rows.map(({ album, ...r }) => r) };
  return { kind: mix ? 'mix' : 'album', name: mix ? clean(video.title) : rows[0].album, rows };
}
// One song that is more than one, cut by hand. songs: [{ t, title }]. Three or more are a record, with the old name.
export function cut(x, songs, have) {
  const [whole] = x.rows, album = songs.length > 2 ? whole.title : '';
  const rows = songs.map(({ t, title }, i) => { const r = { v: x.v, t, e: songs[i + 1]?.t ?? whole.e, artist: whole.artist, title, sure: true, ...(album && { album }) }; return { ...r, key: `${x.v} cut ${i}`, state: stateOf(r, have) }; });
  return { ...x, kind: album ? 'album' : 'song', name: whole.title, rows };
}
// Everything a link brought. have(row): the song we have with this name, or undefined. gone: one you took out before.
export function readAll(found, { known, have }) {
  // Only a song as the title: the channel is the band when we know it, or when it has more of them here.
  const some = found.videos.filter((x) => x.embed !== false), alone = (x) => !splitName(clean(x.title)).artist, count = new Map();
  for (const x of some) if (alone(x)) count.set(x.by, (count.get(x.by) || 0) + 1);
  return some.map((video) => {
    const x = readVideo(video, known);
    if (x.kind === 'song' && x.rows[0].artist && alone(video) && (known(x.rows[0].artist) || count.get(video.by) > 1)) for (const r of x.rows) r.sure = true;
    return { ...x, v: video.v, title: video.title, len: video.len, rows: x.rows.map((r, i) => ({ ...r, key: `${video.v} ${i}`, state: stateOf(r, have) })) };
  });
}
// new: not here yet. here: it gets this video too. check: something is missing, or the two names may be turned around.
export const stateOf = (r, have) => (!r.artist?.trim() || !r.title?.trim() ? 'check' : have(r) ? 'here' : r.sure ? 'new' : 'check');
export const same = (r) => `${artistKey(r.artist)}|${fold(r.title).trim()}`;

// The number of a song, the same as tools/lib.mjs makes: the same band and title always have the same one.
const plain = (text) => String(text ?? '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
export async function songId(artist, title) {
  const bytes = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(`${plain(artist) || artist}|${plain(title) || title}`));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 10);
}
// What is saved: the songs, and the playlists. A compilation or an album is a playlist, and so is a playlist of YouTube, with everything in it.
export async function toSave(found, { name, have, newList }) {
  const rows = [], lists = [], whole = [];
  for (const x of found) {
    const ids = [];
    for (const r of x.rows) {
      const old = have(r), song = old ? old.id : await songId(r.artist.trim(), r.title.trim());
      const next = x.rows.filter((y) => y.t > r.t).sort((a, b) => a.t - b.t)[0], e = r.e && Math.max(r.t + 1, next && next.t < r.e ? next.t : r.e);
      rows.push({ song, artist: old ? old.artist : r.artist.trim(), title: old ? old.title : r.title.trim(), album: old ? '' : r.album || '', v: r.v, t: r.t, e: e || 0 });
      if (!ids.includes(song)) ids.push(song);
    }
    if (x.kind !== 'song') lists.push({ id: newList(), name: (found.length === 1 && name) || x.name.slice(0, 100), songs: ids });
    whole.push(...ids.filter((id) => !whole.includes(id)));
  }
  if (found.length > 1) lists.unshift({ id: newList(), name: name || 'New Songs', songs: whole.slice(0, 1000) });
  return { name: name || found[0].name, rows, lists };
}
