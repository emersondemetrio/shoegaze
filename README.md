<p align="center"><img src="assets/haze.svg" alt="shoegaze, very blurry" width="100%"></p>

<p align="center"><b>a record of records</b></p>

<p align="center"><i>All the shoegaze you ever needed.<br>All of it slightly out of focus.</i></p>

<br>

<p align="center">░░░░▒▒▒▒▓▓▓▓ &nbsp; <b><a href="https://shoegaze.io/">shoegaze.io</a></b> &nbsp; ▓▓▓▓▒▒▒▒░░░░</p>

<p align="center"><a href="https://shoegaze.io/"><img src="assets/home.jpg" alt="a song with its record in front of a blurry sunset, the moods under it, and the player at the bottom" width="100%"></a></p>

<br>

### w h a t &nbsp; i s &nbsp; t h i s

I listen to a lot of long shoegaze compilations. I hear a song I love, I go looking for it, and many times the compilation is the only place that has it.

So every song has its own page here. 4,221 songs you can play, by 4,001 bands. If a video disappears, the song, the band and the album are still written down.

Some of them have my story with them too. Where I was, what I was doing, why I still listen to it.

Press play, leave it on. Or press YOLO: a random second of a random compilation. Good luck.

<p align="center"><img src="assets/phone.jpg" alt="the phone version: home, a song, a playlist and the photo page" width="100%"></p>

<br>

### h o w &nbsp; i t &nbsp; s o u n d s

~ ~ ~ &nbsp; loud

~ ~ &nbsp; far away

~ &nbsp; like someone singing in the next room

<br>

### t h e &nbsp; s k y

It moves. So slowly that you never catch it.

Put a song on, look away, look back.

<p align="center"><img src="assets/moods.jpg" alt="the four moods: hazy, colorful, dark and melancholic" width="100%"></p>

<br>

### t h e &nbsp; c o v e r s

Every cover is painted, in the colors of the real record.

<p align="center"><img src="assets/covers.jpg" alt="eight painted covers, each in the colors of the real record" width="100%"></p>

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

### w h a t &nbsp; y o u &nbsp; c a n &nbsp; d o

Listening is for everybody. What has to be kept needs an account.

| Without an account | With an account |
|---|---|
| play any song, playlist, compilation, band or mood | star songs, and follow bands |
| play similar songs, one after the other | grade songs from 1 to 10. Best Songs ranks them |
| search songs and bands | make your own playlists |
| listen to the page of any shoegazer (`/@name`) | have a page of your own, with the playlists you open |
| see where a song is, and where to find more | dislike a song, and it goes to Renegade Shoegaze |
| see what you played, most played and never finished | set the mood and the colors of a song |
| shoegaze a photo, or make a wallpaper | have all of it on your phone and your computer |

<br>

### t h e &nbsp; b o r i n g &nbsp; p a r t &nbsp; ( i n &nbsp; f o c u s )

[Svelte 5](https://svelte.dev), [Vite](https://vite.dev) and plain JavaScript. The songs are JSON files in this repo, and the sound comes from YouTube's own player. A small web server in Node and a [PocketBase](https://pocketbase.io) database run on my own server.

```bash
npm install
npm run dev      # local server
npm test         # tests
npm run build    # writes dist/
```

My own server builds the site ([`jobs/builder.js`](jobs/builder.js)). Every minute it looks for something new on `main`, runs the tests, builds, and the site starts again with it. When something is broken, the old version stays. GitHub does the same into the branch `live`, as a spare.

Next to it, [`jobs/keeper.js`](jobs/keeper.js) keeps a checked copy of the whole database for every night, and reads the bands of the Yellow Book once a month.

#### Addresses

| | |
|---|---|
| `/` | home |
| `/s/ff38a2206c` | a song |
| `/a/t6gbk1`, `/bands` | a band, and all of them |
| `/90`, `/2e7q`, `/favorites`, `/best`, `/all` | a list |
| `/book` | the Yellow Book, every band from A to Z |
| `/hazy`, `/dreamy`, `/electronic`, `/colorful`, `/dark`, `/melancholic` | a mood |
| `/@name`, `/@name/ID` | the page of a shoegazer, and a playlist on it |
| `/library`, `/compilations` | playlists and compilations |
| `/records` | what plays, as records |
| `/search`, `/art`, `/about` | search, the photo page, and why this exists |

Robots can't see these pages, so they have [`/llms.txt`](https://shoegaze.io/llms.txt), which says what this is and where the data is, and [`/llms-full.txt`](https://shoegaze.io/llms-full.txt), with every band and song. Both are made at every build by [`tools/llms.js`](tools/llms.js).

Old addresses with a `#` still open. A link you send has its own picture, painted by the server.

#### Songs

Many of these songs live inside compilations that are over two hours long. So a song is a video, a start and an end:

```json
{
  "id": "8e11ad975d",
  "artist": "Housing Crash",
  "title": "Noncasual",
  "videos": [{ "v": "KxO10JSWyKI", "t": 270, "e": 503 }]
}
```

- A song can have more than one video. If one is gone or blocked in your country, the next one plays.
- A song that is not on YouTube plays from SoundCloud or Bandcamp.
- A video that is a whole album can be split into its songs.
- **Sources** are the places that have the song. **More** is where to look for the rest.

#### The player

- Only a click starts or changes a song. The music never moves the page: play something anywhere, and you stay where you are. The player says which playlist it comes from.
- The cover of a playlist or a band opens it, and the small button on it plays. The cover of a song plays.
- There is one player. It is never built again, so the music goes on while you move around the site.
- One tab plays at a time. Starting one pauses the others.
- Reload the page and press play: the song goes on from where you left it.
- Random likes high grades, and almost never picks a song you disliked.
- After a compilation comes the next one. Other lists start over. The music does not stop.
- A video that YouTube refuses is skipped and remembered for a week. Six in a row means YouTube refuses your connection: then nothing is remembered, and the site says so.
- The media keys of a computer work.

#### Follow the rabbit

Shoegaze is repetition. Turn on **play similar** and the song you hear becomes the start of a chain: every next song sounds like the one before it.

- "Sounds like" is measured, not guessed from tags. [`tools/sound.js`](tools/sound.js) listens to the 30 seconds of a free preview and writes down 87 numbers: the color of the sound, how much is tone and how much is fuzz, brightness, drums, tempo, harmony, stereo, and how much it repeats itself. No audio is kept.
- Those are squeezed into 24 numbers per song. Two songs are close when their numbers are close.
- It happens by itself on my own server ([`rabbit/service.js`](rabbit/service.js)). Every hour it looks for songs it has not heard, and finds them on Deezer or Apple. `public/data/sound.json` is an old copy, for when the rabbit does not answer.
- A link in the chain is the closest song to the last one (55%), and it keeps an eye on the song you started from (45%), or it would drift away. A band comes back after five other songs at the earliest, and songs you graded below 4 stay out.
- Does it hear anything? Take a song, and look for another one by the same band among everything measured. It is in the closest 5% about 23% of the time (3,131 songs, January 2027, tested on bands it did not learn from), and luck would be 5%. All of this is one genre, so everything is a bit alike to begin with.
- Not every song has a preview. Those can start a chain, with another song by the band standing in, but they are never a link in one.

#### Covers and colors

- No cover images. A cover is noise painted on a canvas. The band's name is the seed, so a band always gets the same clouds.
- 1,740 songs have the four main colors of their real record. Only the four color codes are kept. The other covers get one of thirteen looks.
- Nine looks are named after records: loveless, colour trip, souvlaki, treasure, stratosphere, nowhere, pipe dreams, around and seabed sunset. They are about how those records feel.
- The round button on top puts the whole site in the colors of a look. On **Auto** the site takes the colors of the song that plays.

#### The loading screen

The one photo on the site: a guitarist who comes into focus while the songs load. It was made with ChatGPT. It is 13 KB, inside `index.html`, so it is there before anything else.

#### The sky

Noise too, painted on a canvas of 260 x 170 and stretched until it blurs. A new one is painted every 25 seconds, a few rows at a time, and fades in over the old one. If your device asks for less motion, the clouds stay put and only the colors change.

#### Shoegaze yourself

[`src/lib/haze.js`](src/lib/haze.js) is a chain of small WebGL2 programs: blur, glow, echo, color, light leaks and grain. A photo or the camera goes in, and it never leaves your device. The knobs are haze, blur, glow, color, grain and echo.

Without a photo it can make a wallpaper, as big as your screen. [`src/lib/dream.js`](src/lib/dream.js) paints it from one number.

#### Where things are

| | |
|---|---|
| `src/App.svelte` | what plays, and what comes next |
| `src/phone/`, `src/desk/` | the pages that are different on a phone and on a computer |
| `src/lib/` | everything they share |
| `src/lib/Button.svelte`, `Round.svelte`, `Knob.svelte`, `Row.svelte`, `Tile.svelte`, `Modal.svelte` | the parts every page is made of |
| `src/lib/player.svelte.js`, `others.js` | the player |
| `src/lib/Song.svelte`, `Works.svelte`, `Links.svelte` | a song, a band, and where to find them |
| `src/lib/skies.js`, `looks.svelte.js`, `colors.svelte.js` | covers, the colors of a song, the colors of the site |
| `src/lib/Art.svelte`, `haze.js`, `dream.js` | the photo page |
| `src/lib/rabbit.svelte.js` | similar songs |
| `src/lib/account.svelte.js` | accounts, and saving |
| `src/lib/lights.svelte.js`, `Seek.svelte` | the time bar, and the light around it that goes with the colors |
| `src/lib/Add.svelte`, `db/pb_hooks/add.js` | the admin's page that adds songs from a YouTube link |
| `server/` | the web server, and the pictures of links |
| `db/` | the database |
| `youtube/` | reads the names and times of a YouTube link, for that page |
| `public/data/` | songs, playlists, bands, moods, colors and sound |
| `tools/` | the scripts that fill in the data |

#### The data

```bash
node tools/import.mjs                      # tracklists become songs and playlists
node tools/lists.mjs                       # albums, links and more playlists
node tools/videos.mjs                      # videos for the songs that had none
node tools/covers.mjs round.json           # the colors of the real records
node tools/pages.mjs round.json wiki.json artists.json  # the pages of every band
node tools/guard.mjs                       # stops if something would be lost
```

The scripts only add. Nothing leaves this list by accident, and once a day what everybody can see in the database is copied to [`backup/`](backup).

`round.json` is what [MusicBrainz](https://musicbrainz.org) and the [Cover Art Archive](https://coverartarchive.org) know about these bands. It is made on GitHub, on the branch `round`. A band only counts when one of our songs is theirs.

<br>

<p align="center"><sub>the noise belongs to the bands. if a song stays with you, buy it from them.</sub></p>

<br>

<p align="center"><sub>v o c a l s &nbsp; a r e &nbsp; l o w &nbsp; i n &nbsp; t h e &nbsp; m i x &nbsp; o n &nbsp; p u r p o s e</sub></p>
