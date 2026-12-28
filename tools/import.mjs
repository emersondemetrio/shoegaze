// Turns public/data/tracklists.json (the text of each compilation) into public/data/songs.json and public/data/playlists.json.
import { load, save, parseLine, remember, songId } from './lib.mjs';

const today = new Date().toISOString().slice(0, 10);
const LAST = 101;
const data = await load('songs');
const old = await load('playlists').catch(() => ({ playlists: [] }));
const volumes = new Map();
const odd = [];

for (const video of await load('tracklists')) {
  const number = Number(video.name.match(/Vol\.?\s*(\d+)/i)?.[1]);
  if (!number) continue;
  const tracks = [];
  for (const x of video.lines.map(parseLine)) {
    if (!(x.artist && x.title)) {
      // Some lines have a band and no song name. The band is still worth keeping.
      const artist = (x.artist || x.title).replace(/\s+[-–]$/, '');
      odd.push(`${number}: ${artist}`);
      if (!artist || tracks.some((y) => y.n === x.n)) continue;
      Object.assign(x, { artist, title: 'title unknown' });
    }
    tracks.push(x);
  }
  const timed = tracks.filter((x) => x.t !== null).sort((a, b) => a.t - b.t);
  timed.forEach((x, i) => { x.e = timed[i + 1]?.t ?? video.len; });
  const from = `Shoegaze Compilation Vol.${number}`;
  const volume = volumes.get(number) || { n: number, name: `Shoegaze Compilation #${number}`, videos: [], tracks: new Map() };
  volumes.set(number, volume);
  volume.videos.push({ v: video.v, blocked: video.status !== 'OK' || undefined, again: /re-?upload/i.test(video.name) || undefined });
  for (const [i, x] of tracks.entries()) {
    const song = remember(data.songs, { artist: x.artist, title: x.title, ...(x.t !== null && x.e > x.t && { video: { v: video.v, t: x.t, e: x.e, from } }) }, today);
    if (!song.videos && !song.found?.includes(from)) (song.found ??= []).push(from);
    if (!volume.tracks.has(song.id)) volume.tracks.set(song.id, x.n ?? i + 1);
  }
}
const playlists = new Map(old.playlists.map((p) => [p.n, p]));
for (const { tracks, ...volume } of volumes.values()) {
  const order = [...tracks].sort((a, b) => a[1] - b[1]).map(([id]) => id);
  const before = playlists.get(volume.n)?.songs || [];
  playlists.set(volume.n, { ...volume, songs: [...order, ...before.filter((id) => !order.includes(id))] });
}
const list = [...playlists.values()].sort((a, b) => a.n - b.n);
const missing = Array.from({ length: LAST }, (_, i) => i + 1).filter((n) => !playlists.has(n));
await save('songs', data);
await save('playlists', { missing, playlists: list });
console.log(`${data.songs.length} songs, ${new Set(data.songs.map((s) => s.artist)).size} artists, ${list.length} playlists.`);
console.log(`${data.songs.filter((s) => !s.videos).length} songs were cut from their video. Missing volumes: ${missing.join(', ')}.`);
if (odd.length) console.log(`Not understood: ${odd.length}\n${odd.join('\n')}`);
