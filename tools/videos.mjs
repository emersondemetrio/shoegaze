// Gives a song its own YouTube video when it has none that plays. Reads public/data/found-videos.json:
// { songId: [[videoId, seconds, title, channel], ...] }, best match first. It only adds.
import { load, save } from './lib.mjs';

const data = await load('songs');
const found = await load('found-videos');
let count = 0;
for (const song of data.songs) {
  for (const [v, seconds] of (found[song.id] || []).slice(0, 3)) {
    if (song.videos?.some((x) => x.v === v)) continue;
    (song.videos ??= []).push({ v, t: 0, e: seconds, from: 'YouTube search' });
    count++;
  }
}
await save('songs', data);
console.log(`${count} videos added.`);
