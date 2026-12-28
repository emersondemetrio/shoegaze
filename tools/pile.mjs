// Adds every song from the playlists in data/sources.json to data/songs.json.
import { load, save, parseTracks, isoSeconds, remember } from './lib.mjs';

const key = process.env.YOUTUBE_API_KEY;
if (!key) {
  console.error('YOUTUBE_API_KEY is missing. Add it in Settings > Secrets and variables > Actions.');
  process.exit(1);
}
async function api(path, params) {
  const res = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(params)}`, { headers: { 'X-goog-api-key': key } });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

const today = new Date().toISOString().slice(0, 10);
const data = await load('songs');
const before = data.songs.length;
const wanted = new Map(); // video id -> filter
for (const source of (await load('sources')).playlists) {
  let pageToken = '';
  do {
    const page = await api('playlistItems', { part: 'contentDetails', playlistId: source.id, maxResults: 50, ...(pageToken && { pageToken }) });
    for (const item of page.items) wanted.set(item.contentDetails.videoId, new RegExp(source.only || '.', 'i'));
    pageToken = page.nextPageToken;
  } while (pageToken);
}
// Videos we already know are checked too, so we notice when one disappears.
const known = new Set(data.songs.flatMap((s) => (s.videos || []).map((x) => x.v)));
const ids = [...new Set([...wanted.keys(), ...known])];
const seen = new Map();
const missing = [];
for (let i = 0; i < ids.length; i += 50) {
  const page = await api('videos', { part: 'snippet,contentDetails,status', id: ids.slice(i, i + 50).join(',') });
  for (const video of page.items) {
    seen.set(video.id, video.status.embeddable);
    const from = video.snippet.title;
    if (!wanted.get(video.id)?.test(from)) continue;
    const tracks = parseTracks(video.snippet.description, isoSeconds(video.contentDetails.duration));
    if (!tracks.length) missing.push({ v: video.id, name: from });
    for (const { artist, title, t, e } of tracks) remember(data.songs, { artist, title, video: { v: video.id, t, e, from } }, today);
  }
}
for (const x of data.songs.flatMap((s) => s.videos || [])) {
  if (!seen.has(x.v)) x.gone ??= today; else delete x.gone;
  if (seen.get(x.v) === false) x.noembed = true; else delete x.noembed;
}
data.missing = missing;
await save('songs', data);
console.log(`${data.songs.length - before} new songs, ${data.songs.length} in total.`);
console.log(`${missing.length} volumes have no tracklist.`);
console.log(`${[...seen.values()].filter((x) => !x).length} videos do not allow embedding, ${ids.length - seen.size} are gone.`);
