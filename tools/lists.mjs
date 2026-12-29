// Brings in what was read from Spotify (public/data/spotify-tracks.json) and YouTube (public/data/youtube-lists.json):
// album and Spotify link for the songs we have, the volumes that have no video, and Emerson's own playlists (public/data/mine.json).
// Run it after import.mjs. It only adds.
import { load, save, plain, remember, tiny } from './lib.mjs';

const today = new Date().toISOString().slice(0, 10);
const data = await load('songs');
const { playlists } = await load('playlists');
const old = await load('mine').catch(() => []);
const spotify = await load('spotify-tracks');
const youtube = await load('youtube-lists');

const SAME = { '東京酒吐座(Tokyo Shoegazer)': 'Tokyo Shoegazer' };
const band = (a) => plain(a.replace(/^the\s+/i, '')) || a;
const bare = (t) => plain(t.replace(/\s*[([].*?[)\]]/g, '').replace(/\s+-\s+.*(version|remaster|mix|edit).*$/i, '')) || plain(t) || t;
const exact = new Map(), loose = new Map();
const index = (s) => { for (const [m, k] of [[exact, `${band(s.artist)}|${plain(s.title) || s.title}`], [loose, `${band(s.artist)}|${bare(s.title)}`]]) if (!m.has(k)) m.set(k, s); };
data.songs.forEach(index);
function known(artist, title) {
  for (const a of [artist, artist.split(', ')[0]]) {
    const s = exact.get(`${band(a)}|${plain(title) || title}`) || loose.get(`${band(a)}|${bare(title)}`);
    if (s) return s;
  }
}
const count = { new: 0, album: 0, link: 0 };
function add({ artist, title, album, year, links, video }) {
  artist = SAME[artist] || artist;
  let song = known(artist, title);
  if (!song) { song = remember(data.songs, { artist, title }, today); index(song); count.new++; }
  if (album && !song.album) { song.album = album; count.album++; }
  if (year && !song.year) song.year = year;
  for (const [site, url] of Object.entries(links || {})) if (!song.links?.[site]) { (song.links ??= {})[site] = url; if (site === 'spotify') count.link++; }
  if (video && !song.videos?.some((x) => x.v === video.v && x.t === video.t)) (song.videos ??= []).push(video);
  return song.id;
}
const track = ([title, artist, album, id]) => ({ artist, title, album, links: id ? { spotify: `https://open.spotify.com/track/${id}` } : undefined });
const mine = new Map(old.map((l) => [l.n, l]));
function list(name, songs, extra) {
  const n = plain(name), was = mine.get(n);
  mine.set(n, { ...was, n, id: was?.id || tiny(new Set([...mine.values()].map((l) => l.id))), name, ...extra, videos: was?.videos || extra.videos || [], songs: [...new Set([...(was?.songs || []), ...songs])] });
}

for (const l of youtube) {
  const v = l.mix;
  const songs = l.tracks.map((x, i) => add({ ...x, video: x.v ? { v: x.v, t: 0, e: x.len, from: l.name } : x.t === undefined ? undefined : { v, t: x.t, e: l.tracks[i + 1]?.t ?? l.len, from: l.name } }));
  list(l.name, songs, v ? { mix: true, videos: [{ v }] } : {});
}
for (const l of spotify) {
  if (l.mine) { list(l.name, l.tracks.filter((t) => t[0] && t[1]).map((t) => add(track(t))), { spotify: l.id }); continue; }
  const volume = playlists.find((p) => p.n === l.n);
  if (volume?.videos.length) {
    // The video's own list stays as it is. Spotify only fills in what is missing on songs we know.
    for (const t of l.tracks) if (t[0] && known(SAME[t[1]] || t[1], t[0])) add(track(t));
    continue;
  }
  const songs = l.tracks.filter((t) => t[0] && t[1]).map((t) => add(track(t)));
  if (volume) volume.songs = [...new Set([...volume.songs, ...songs])];
  else playlists.push({ n: l.n, name: l.name, videos: [], songs });
}
playlists.sort((a, b) => a.n - b.n);
const missing = Array.from({ length: 101 }, (_, i) => i + 1).filter((n) => !playlists.some((p) => p.n === n));
await save('songs', data);
await save('playlists', { missing, playlists });
await save('mine', [...mine.values()]);
console.log(`${data.songs.length} songs. ${count.new} new, ${count.album} albums, ${count.link} Spotify links. ${playlists.length} playlists, ${mine.size} of his own. Missing: ${missing.join(', ') || 'none'}.`);
