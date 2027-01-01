<p align="center"><img src="assets/haze.svg" alt="shoegaze, very blurry" width="100%"></p>

<p align="center"><i>All the shoegaze you ever needed.<br>All of it slightly out of focus.</i></p>

<br>

<p align="center">░░░░▒▒▒▒▓▓▓▓ &nbsp; <b><a href="https://shoegaze.io/">shoegaze.io</a></b> &nbsp; ▓▓▓▓▒▒▒▒░░░░</p>

<p align="center"><a href="https://shoegaze.io/"><img src="assets/home.jpg" alt="a song with its record in front of a blurry sunset, the moods under it, and the player at the bottom" width="100%"></a></p>

<br>

### w h a t &nbsp; i s &nbsp; t h i s

Songs find you once, at 2am, and then they are gone.

The ones I loved stay here. 4,221 of them, by 4,001 bands.

Press play, leave it on. Star the ones that hurt, grade them from 1 to 10. Or pick a mood: hazy, colorful, dark, melancholic. The sky follows.

Or press YOLO: a random second of a random compilation. Good luck.

<br>

### h o w &nbsp; i t &nbsp; s o u n d s

~ ~ ~ &nbsp; loud

~ ~ &nbsp; far away

~ &nbsp; like someone singing in the next room

<br>

### t h e &nbsp; s k y

It moves. So slowly that you never catch it.

Put a song on, look away, look back.

<p align="center"><img src="assets/moods.jpg" alt="the page in its four moods: hazy, colorful, dark and melancholic" width="100%"></p>

<br>

### s h o e g a z e &nbsp; y o u r s e l f

A photo goes in. Haze comes out. **[try it](https://shoegaze.io/art)**

<p align="center"><img src="assets/yourself.jpg" alt="a cat and a cup of coffee, before and after" width="100%"></p>

<br>

### p e d a l b o a r d

```text
 guitar ──▶ [ fuzz ] ──▶ [ reverb ] ──▶ [ more reverb ] ──▶ [ reverb ] ──▶ you
```

<br>

### t h e &nbsp; b o r i n g &nbsp; p a r t &nbsp; ( i n &nbsp; f o c u s )

The site is [Svelte 5](https://svelte.dev), [Vite](https://vite.dev) and plain JavaScript. The songs are JSON files in this repo, and the sound comes from YouTube's own player.

It runs on my own server: a small web server in Node, without packages, and [PocketBase](https://pocketbase.io) for the accounts. Listening needs no account. Favorites, grades and playlists do, because they have to be kept somewhere.

```bash
npm install
npm run dev      # local server
npm test         # tests for the data tools
npm run build    # writes dist/
```

A push to `main` runs the tests and builds the site. The result goes to the branch `live`, and my server takes it from there when it starts.

#### One rule

A cover plays, a name takes you there. The same on every page: a band's name opens the band, a song's name opens the song, a playlist's name opens the playlist. The page goes where the music goes: a list, a song and a band's page always change to what plays, address too. You can look around while a song plays, and the page comes along again when you change the song.

| | |
|---|---|
| `/` | home: where you left off, moods, playlists, the bands you follow |
| `/90`, `/2e7q`, `/favorites`, `/all` | a list |
| `/hazy`, `/colorful`, `/dark`, `/melancholic` | a mood |
| `/s/ff38a2206c` | a song: the video, where it is, where to find more, its playlists, and what sounds like it |
| `/bands`, `/a/t6gbk1` | every band, and a band |
| `/records` | what plays, as records |
| `/search` | search |
| `/art` | shoegaze yourself |

Old addresses with a `#` still open. A link you send has a picture of its own, painted by the server, with the cover and the name of what it opens.

The tab says what plays, like Spotify does: `Distress • Trementina`. When nothing plays it says the page: `Whirr | Shoegaze`.

#### Many songs, one video

A lot of these songs live inside compilations that are over two hours long. So a song is a video, a start and an end:

```json
{
  "id": "8e11ad975d",
  "artist": "Housing Crash",
  "title": "Noncasual",
  "videos": [{ "v": "KxO10JSWyKI", "t": 270, "e": 503 }]
}
```

The player checks YouTube's clock twice a second. That keeps the names right, gives each song its own time bar, and knows when to move on. A song can have more than one video, so if one is gone or blocked in your country, the next one plays.

#### The player

[`src/lib/player.svelte.js`](src/lib/player.svelte.js) is the only file that talks to YouTube.

- Only a click starts a song. Flipping through the records just looks around, and they come back with a later song.
- The video sits on its record, on the page of its song, or in the player. It is always the same one, so it never starts over.
- One player per browser. Tabs talk through a `BroadcastChannel`, and the one that starts playing pauses the others.
- A video that YouTube refuses is skipped and remembered for a week. Six in a row means it refuses your connection, not the songs: then nothing is remembered, and it stops and says so.
- Random likes high grades. Every grade is turned into odds with a softmax, so a 10 comes up a lot and a 2 almost never. A switch in the menu turns that off.
- Random has three states: off plays in order, on stays in the playlist and plays every song once per round, and "all" takes any song from any playlist. The music never stops in any of them.
- On a phone the player is a small bar. Tap it, and it opens.
- Old, long links still work.
- Refresh the page and press play: the song goes on from the second you left it, in the same playlist.
- Songs play from YouTube, SoundCloud or Bandcamp, in that order. Bandcamp only starts with its own play button, so random and the next song skip those.
- Every band has a page: where they live online, their records, their songs, and the bands close to them.
- **Sources** are places that have this very song, or the band's own pages. **More** is where to look for the rest. On an Android phone the Spotify search opens the app.
- The media keys of a computer work: previous, play and next (F7, F8 and F9 on a MacBook).
- Thumbs down is the opposite of a star: the next song starts at once, and this one goes to a playlist called Renegade Shoegaze. Random, moods and YOLO give a renegade a twentieth of its chance, true random too. Play similar never picks one. In a normal playlist it keeps its place.
- "not shoegaze" takes a song out: on its page, and in the box behind the rank icon. Only for the admin. It is gone from every list at once, and nothing is deleted.
- YOLO rolls a compilation and then a second inside it, skipping the first and last 5%, and always leaves you at least 40 seconds of the song.
- There is always a next song. After a compilation comes the next one, and other lists start over.

#### Follow the rabbit

Shoegaze is repetition. Turn on **play similar** and the song you hear becomes the start of a chain: every next song sounds like the one before it.

- "Sounds like" is measured, not guessed from tags. [`tools/sound.js`](tools/sound.js) listens to 15 seconds of a preview and writes down 87 numbers: the colour of the sound, how much is tone and how much is fuzz, brightness, drums, tempo, harmony, stereo, and how much it repeats itself. No audio is kept.
- Those are squeezed into 24 numbers per song in `public/data/sound.json`. Two songs are close when their numbers point the same way.
- A link in the chain is the closest song to the last one (55%), and it keeps an eye on the song you started from (45%), or it would drift away. A band comes back after five other songs at the earliest, and songs you graded below 4 stay out.
- Does it hear anything? Take a song, and look for another one by the same band among everything measured. It is in the closest 5% about 23% of the time (tested on 124 bands), and luck would be 5%. All of this is one genre, so everything is a bit alike to begin with.
- Not every song has a preview. Those can start a chain, with another song by the band standing in, but they are never a link in one.

#### The records

- The list can hold thousands of records, but only the ones near the middle are built.
- There are no cover images. Each cover is noise painted on a canvas. The band's name is the seed, so a band always gets the same clouds.
- The colors are the four main colors of the real record, when it is known. That is the case for 1,740 songs. Only the four color codes are kept, in `public/data/covers.json`. Every other cover gets one of the looks below.

<p align="center"><img src="assets/covers.jpg" alt="eight painted covers, each in the colors of the real record" width="100%"></p>

#### The sky

- No video and no image files. The sky is noise painted on a small canvas, 260 x 170, and stretched until it blurs.
- It never ends and never comes back. Every mood has three skies, and so does the page without a mood. Each new sky is a different blend of two of them, with the colours turned a little. One slides into the next in under two minutes while the clouds drift.
- It goes by the clock, so a reload does not start it over.
- A new sky is painted every 25 seconds, ten rows at a time while the browser is idle. Then it fades in over the old one, so it never gets in the way of the music.
- If your device asks for less motion, the clouds stay put and only the colours change.

#### Shoegaze yourself

[`src/lib/haze.js`](src/lib/haze.js) is a chain of small WebGL2 programs, written for this. A photo or the camera goes in, and it never leaves the device: there is no server to send it to.

1. A small, blurred copy of the picture, and another one with only the bright parts.
2. The picture itself, smeared in one direction and with its color channels slightly apart. It stays on top of the blur, so a face is still a face.
3. Two larger, moved copies: the echo.
4. The light of the picture picks a color from the sunset, with violet and pink drifting through it like clouds.
5. Light leaks, a soft edge and grain.

The round button on top puts the whole site in the colors of a look. **Auto** takes the colors of the song that plays: the first song at once, the next ones after ten seconds. They are the same ones its cover is painted in. On the page of a song you can pick another, for that song or for all of its band. You need an account for that.

There are thirteen looks. Nine are named after shoegaze records: loveless, colour trip, souvlaki, treasure, stratosphere, nowhere, pipe dreams, around and seabed sunset. They are about how those records feel, and no sleeve was copied. Sunset has the colors of the site. Each one is a list of numbers and five colors in that file. Drag on the photo to change the haze, hold it to see the original.

Without a photo it can make a wallpaper. [`src/lib/dream.js`](src/lib/dream.js) paints it from one number: a sky, a sea, hills in fog, flowers out of focus, lights at night, or folds of cloth. Then it goes through the same looks and knobs. The file is as big as your screen.

The top of [`src/lib/Art.svelte`](src/lib/Art.svelte) lists every state the page can be in. One rule holds for all of them: a failure never takes away the photo you had.

#### Where things are

| | |
|---|---|
| `src/App.svelte` | the music: what plays, and what comes next |
| `src/lib/` | everything that the phone and the computer share |
| `src/phone/`, `src/desk/` | the pages that are different on a phone and on a computer |
| `src/lib/player.svelte.js`, `others.js` | the one player: YouTube's, or SoundCloud's and Bandcamp's |
| `src/lib/Song.svelte`, `Works.svelte`, `Links.svelte` | a song, a band, and where to find them |
| `src/lib/Modal.svelte`, `Button.svelte`, `Round.svelte`, `Knob.svelte`, `Row.svelte`, `Tile.svelte` | the parts every page is made of. Fix one, and it is fixed everywhere |
| `src/lib/Act.svelte` | what you can do with a song: star, grade, playlist, mood, thumbs down |
| `src/lib/skies.js`, `Cover.svelte` | the painted covers |
| `src/lib/looks.svelte.js` | the colors of a song: the ones picked for it, the ones of its record, or a look |
| `src/lib/colors.svelte.js` | the round button on top: the colors of the whole site |
| `src/lib/rabbit.svelte.js` | play similar: the chain of songs |
| `src/lib/Sky.svelte` | the slow drift |
| `src/lib/Art.svelte`, `Turn.svelte`, `haze.js`, `dream.js` | shoegaze yourself |
| `src/lib/account.svelte.js`, `wall.svelte.js`, `marks.svelte.js` | signing in, and stars, grades, moods and thumbs down |
| `src/lib/road.js` | the addresses |
| `server/` | the web server of shoegaze.io, and the pictures of links |
| `db/` | the database: accounts, favorites, grades, playlists and plays |
| `public/data/songs.json` | every song |
| `public/data/playlists.json`, `mine.json` | the lists, as song ids |
| `public/data/bands.json` | the pages of 1,973 bands |
| `public/data/covers.json` | the colors of the real records |
| `public/data/moods.json` | a first guess of which song has which mood, picked from titles |
| `public/data/sound.json` | how every song sounds, in 24 numbers |
| `tools/` | scripts that read tracklists and fill in the data |

#### The data

```bash
node tools/import.mjs   # tracklists become songs and playlists
node tools/lists.mjs    # albums, links and more playlists
node tools/videos.mjs   # videos for the songs that had none
node tools/covers.mjs round.json           # the colors of the real records
node tools/pages.mjs round.json wiki.json  # the pages of every band
node tools/guard.mjs    # stops if a song, a link, a video or a note would be lost
```

The scripts only add. Nothing leaves this list by accident.

`round.json` is what MusicBrainz and the Cover Art Archive know about our bands. It is made on GitHub, on the branch `round`: it reads the whole database that MusicBrainz publishes, which takes about two hours, and keeps what is about us. A band only counts when one of our songs is theirs.

What the admin stars, grades and changes is what everybody sees on the site. Everybody else has their own. Once a day a copy of the admin's is saved in [`backup/`](backup).

<br>

<p align="center"><sub>the noise belongs to the bands. if a song stays with you, buy it from them.</sub></p>

<br>

<p align="center"><sub>v o c a l s &nbsp; a r e &nbsp; l o w &nbsp; i n &nbsp; t h e &nbsp; m i x &nbsp; o n &nbsp; p u r p o s e</sub></p>
