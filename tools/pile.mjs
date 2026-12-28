// Reads the tracklists of the playlists in public/data/sources.json through YouTube's API, into public/data/tracklists.json.
// YOUTUBE_API_KEY=... node tools/pile.mjs && node tools/import.mjs && node tools/guard.mjs
import { load, save, isoSeconds } from './lib.mjs';

const key = process.env.YOUTUBE_API_KEY;
if (!key) {
  console.error('YOUTUBE_API_KEY is missing. Create one in Google Cloud, for the YouTube Data API v3.');
  process.exit(1);
}
async function api(path, params) {
  const res = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(params)}`, { headers: { 'X-goog-api-key': key } });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

const lists = await load('tracklists');
const have = new Set(lists.map((x) => x.v));
const ids = new Map();
for (const source of (await load('sources')).playlists) {
  let pageToken = '';
  do {
    const page = await api('playlistItems', { part: 'contentDetails', playlistId: source.id, maxResults: 50, ...(pageToken && { pageToken }) });
    for (const item of page.items) if (!have.has(item.contentDetails.videoId)) ids.set(item.contentDetails.videoId, new RegExp(source.only || '.', 'i'));
    pageToken = page.nextPageToken;
  } while (pageToken);
}
const wanted = [...ids.keys()];
let added = 0;
for (let i = 0; i < wanted.length; i += 50) {
  const page = await api('videos', { part: 'snippet,contentDetails,status', id: wanted.slice(i, i + 50).join(',') });
  for (const video of page.items) {
    const name = video.snippet.title;
    if (!ids.get(video.id).test(name)) continue;
    const lines = video.snippet.description.split('\n').map((l) => l.trim()).filter((l) => /^\W*\d{1,3}\s*[.)]\s*\S/.test(l));
    if (!lines.length) { console.log(`No tracklist: ${name}`); continue; }
    lists.push({ v: video.id, name, len: isoSeconds(video.contentDetails.duration), embed: video.status.embeddable, status: 'OK', lines });
    added++;
  }
}
await save('tracklists', lists);
console.log(`${added} new tracklists, ${lists.length} in total.`);
