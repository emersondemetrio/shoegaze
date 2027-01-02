// What robots read: /llms.txt says what this site is and where its data is, /llms-full.txt has every band and every song.
// The pages need JavaScript, so without these a robot sees a title and nothing else. Made from the data at every build (vite.config.js), so the numbers are right.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeCatalog, artistKey, songLink, bandLink } from '../src/lib/catalog.js';

const SITE = 'https://shoegaze.io/', REPO = 'https://github.com/emersondemetrio/shoegaze.io';
const line = (text) => String(text).replace(/\s+/g, ' ').trim();
const named = (text) => line(text).replace(/[[\]]/g, '\\$&');

export function llms(data = join(import.meta.dirname, '..', 'public', 'data')) {
  const read = (name) => JSON.parse(readFileSync(join(data, name + '.json')));
  const { all, missing, artists, volumes, mine } = makeCatalog(['songs', 'links', 'playlists', 'mine', 'moods', 'covers'].map(read));
  const places = read('bands'), n = (x) => x.toLocaleString('en');
  const bands = [...artists.values()].map((a) => ({ name: line(a.name), songs: a.songs, place: places[artistKey(a.songs[0].artist)]?.place })).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const one = all.find((s) => s.artist === 'Whirr' && s.title === 'Drain') || all[0];

  const short = `# shoegaze.io

> A personal archive and player of shoegaze music: ${n(all.length)} songs you can play, by ${n(bands.length)} bands, in ${n(volumes.length)} compilations and ${n(mine.length)} playlists. Made by Emerson Demetrio, from Florianópolis, Brazil.

Base URL: ${SITE}

Many of these songs only exist inside compilations on YouTube that are hours long. Here every song has its own page. If a video disappears, the song, the band and the album are still written down.

The pages are drawn by JavaScript. Without it you only get a title and a description, so read the files below. They are what the site itself reads.

### Addresses

- \`/s/{id}\` is a song. \`{id}\` is the \`id\` in songs.json. Example: ${SITE}${songLink(one)} is ${line(one.title)} by ${line(one.artist)}.
- \`/a/{id}\` is a band. Every band and its address is in llms-full.txt. Example: ${SITE}${bandLink(one)} is ${line(one.artist)}.
- \`/{n}\` is a compilation, and \`/{id}\` is a playlist. \`n\` is in playlists.json, \`id\` is in mine.json.
- \`/book\` is the Yellow Book: every shoegaze band out there, from A to Z. The list is in /data/scene.json, and comes from MusicBrainz.
- \`/hazy\`, \`/dreamy\`, \`/electronic\`, \`/colorful\`, \`/dark\` and \`/melancholic\` are moods.

### Good to know

- The music belongs to the bands. Nothing is hosted here: songs play from YouTube, SoundCloud or Bandcamp.
- A song is a video, a start and an end in seconds: \`"videos": [{ "v": "YouTube id", "t": 270, "e": 503 }]\`. With more than one video, the next one is used when one is gone.
- A song in the data is not proof that its video still plays.
- Most moods are a first guess from the title of the song. Don't treat them as facts.
- There is no search address and no public API. To find something, search llms-full.txt or songs.json.
- To point somebody to a song, link its page here.

## Start here

- [Every band and song](llms-full.txt): plain text, each with its address
- [About](about): why this exists (needs JavaScript)
- [README](${REPO}/blob/main/README.md): how it all works, in words

## Data

- [songs.json](data/songs.json): every song, with band, title, album, videos and links${missing.length ? `. ${n(missing.length)} of them have no place to play yet` : ''}
- [bands.json](data/bands.json): where a band is from, and its pages on other sites. The key is the name of the band in small letters, without spaces
- [playlists.json](data/playlists.json): the compilations, with their videos and song ids in order
- [mine.json](data/mine.json): the playlists, with song ids
- [moods.json](data/moods.json): song ids by mood
- [sound.json](data/sound.json): how a song sounds, as 24 numbers from -128 to 127, in base64. Two songs are alike when their numbers point the same way
- [covers.json](data/covers.json): the main colors of the real records
- [backup](${REPO}/tree/main/backup): favorites, grades and moods set by hand, copied from the database once a day

## Code

- [Repository](${REPO}): Svelte 5, Vite, Node and PocketBase
`;

  const full = `# shoegaze.io: every band and song

> ${n(all.length)} songs by ${n(bands.length)} bands, from A to Z. What this site is: ${SITE}llms.txt

Each band is a heading, with where it is from when that is known. Under it are its songs, with the album when that is known.

${bands.map((b) => `## [${named(b.name)}](${SITE}${bandLink(b.songs[0])})${b.place ? ` (${line(b.place)})` : ''}\n\n${b.songs.map((s) => `- [${named(s.title)}](${SITE}${songLink(s)})${s.album ? `: ${line(s.album)}` : ''}`).join('\n')}`).join('\n\n')}
`;
  return { 'llms.txt': short, 'llms-full.txt': full };
}

// For Vite: the files are in the built site, and on your computer too.
export const robots = () => ({
  name: 'llms',
  generateBundle() { for (const [fileName, source] of Object.entries(llms())) this.emitFile({ type: 'asset', fileName, source }); },
  configureServer(server) { server.middlewares.use((req, res, next) => { const text = /^\/llms(-full)?\.txt$/.test(req.url) && llms()[req.url.slice(1)]; if (!text) return next(); res.setHeader('content-type', 'text/plain; charset=utf-8'); res.end(text); }); },
});
