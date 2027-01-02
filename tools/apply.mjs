// Applies the lines of a "wall" issue to public/data/songs.json.
//   band KEY LINK (a page of a band, saved in bands.json) | follow KEY | unfollow KEY | video ID LINK (YouTube, SoundCloud or Bandcamp) | grade ID 1-10 (0 takes the grade away) | love ID | unlove ID | remove ID (not shoegaze: the song moves to removed.json) | restore ID | skip ID | unskip ID | mood ID hazy,dark (or none) | add {"url","artist","title","album","note"}
import { load, save, splitName, siteOf, remember, songId, takeOut, bringBack } from './lib.mjs';

const text = (x) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
const today = new Date().toISOString().slice(0, 10);
const data = await load('songs'), bands = await load('bands'), removed = await load('removed');
let done = 0;

function video(link) {
  const url = new URL(link);
  const v = url.hostname.endsWith('youtu.be') ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.split('/')[2];
  if (!/^[\w-]{11}$/.test(v || '')) return null;
  const at = (url.searchParams.get('t') || '0').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/) || [];
  return { v, t: Number(at[1] || 0) * 3600 + Number(at[2] || 0) * 60 + Number(at[3] || 0) };
}
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&quot;/g, '"').replace(/&#x27;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// Reads artist, title and album from the page behind a link.
async function lookUp(site, link) {
  const ask = (url) => fetch(url, { signal: AbortSignal.timeout(20000) });
  try {
    if (site === 'youtube') {
      const x = await (await ask(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(link)}`)).json();
      const name = splitName(x.title.replace(/\s*[([][^)\]]*(official|video|audio|lyric|visualizer|hd|hq)[^)\]]*[)\]]/gi, ''));
      return { title: name.title, artist: name.artist || x.author_name.replace(/ - Topic$/, '') };
    }
    if (site === 'soundcloud') {
      const x = await (await ask(`https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(link)}`)).json();
      const name = splitName(x.title.endsWith(` by ${x.author_name}`) ? x.title.slice(0, -4 - x.author_name.length) : x.title);
      return { title: name.title, artist: name.artist || x.author_name, embed: x.html.match(/src="(https:\/\/w\.soundcloud\.com\/player\/[^"]+)"/)?.[1].replace(/&amp;/g, '&') };
    }
    if (site === 'bandcamp') {
      const html = await (await ask(link)).text();
      const meta = (p) => decode(html.match(new RegExp(`<meta[^>]+property="${p}"[^>]+content="([^"]*)"`))?.[1] || '');
      const [, title, artist] = meta('og:title').match(/^(.*), by (.*)$/) || [];
      return { title, artist, album: decode(html.match(/from the album (.*?)(?:"|, released)/)?.[1] || ''), embed: meta('og:video').match(/^https:\/\/bandcamp\.com\/EmbeddedPlayer\/[^\s"]+$/)?.[0] };
    }
  } catch (error) { console.log(`Could not read ${link}: ${error.message}`); }
  return {};
}

for (const line of (process.env.BODY || '').split('\n').map((l) => l.trim())) {
  const [, verb, rest] = line.match(/^(video|grade|mood|love|unlove|renegade|forgive|remove|restore|skip|unskip|add|band|follow|unfollow)\s+(.+)$/) || [];
  if (!verb) continue;
  if (verb === 'remove' || verb === 'restore') {
    // The name after the ID is only there to read.
    const id = rest.split(/\s+/)[0], song = verb === 'remove' ? takeOut(data.songs, removed, id, today) : bringBack(data.songs, removed, id);
    if (!song) { console.log(`Nothing to ${verb}:`, rest); continue; }
    console.log(`${verb}: ${song.artist} - ${song.title}`);
  } else if (verb === 'band') {
    const [key, url] = rest.split(/\s+/), name = decodeURIComponent(key);
    if (!siteOf(url)) throw new Error(`Not a link: ${line}`);
    const band = bands[name] ??= {};
    band.pages = [...new Set([url, ...(band.pages || [])])];
  } else if (verb === 'follow' || verb === 'unfollow') {
    const name = decodeURIComponent(rest.trim());
    if (verb === 'follow') (bands[name] ??= {}).follow ??= today; else if (bands[name]) delete bands[name].follow;
  } else if (verb === 'add') {
    let x;
    try { x = JSON.parse(rest); } catch { throw new Error(`Could not read: ${line}`); }
    const site = x.url ? siteOf(x.url) : null;
    const info = site && !(text(x.title) && text(x.artist) && !['bandcamp', 'soundcloud'].includes(site)) ? await lookUp(site, x.url) : {};
    const song = { artist: text(x.artist) || text(info.artist), title: text(x.title) || text(info.title), album: text(x.album) || text(info.album), note: text(x.note), embed: info.embed };
    if (!song.title) throw new Error(`No title for ${x.url}. Send it again with the artist and title filled in.`);
    const at = site === 'youtube' ? video(x.url) : null;
    if (at) song.video = at; else if (site) song.links = { [site]: x.url };
    bringBack(data.songs, removed, songId(song.artist, song.title)); // added by hand, so it is wanted again
    remember(data.songs, song, today).loved ??= today;
  } else {
    const [id, grade] = rest.split(/\s+/);
    const song = data.songs.find((s) => s.id === id);
    if (!song) { console.log('Unknown song:', rest); continue; }
    if (verb === 'video') {
      const site = siteOf(grade);
      if (site === 'soundcloud' || site === 'bandcamp') {
        const was = song.links?.[site];
        if (was && was !== grade) song.links[site + ' 2'] = was;
        (song.links ??= {})[site] = grade;
        // Bandcamp's player needs a number from the page. Without it the link is still saved.
        if (site === 'bandcamp') { const { embed } = await lookUp(site, grade); if (embed) song.embed = embed; else console.log(`No player found for ${grade}. The link is saved.`); }
        done++; continue;
      }
      const x = site === 'youtube' ? video(grade) : null;
      if (!x) throw new Error(`Not a link to a song: ${line}`);
      if (!song.videos?.some((y) => y.v === x.v && y.t === x.t)) (song.videos ??= []).unshift({ ...x, from: 'Emerson' });
    }
    if (verb === 'grade') {
      if (!/^(10|\d)$/.test(grade || '')) throw new Error(`A grade goes from 1 to 10: ${line}`);
      if (Number(grade)) song.grade = Number(grade); else delete song.grade;
    }
    if (verb === 'mood') {
      const moods = grade === 'none' ? [] : (grade || '').split(',');
      if (moods.some((m) => !['colorful', 'dark', 'dreamy', 'electronic', 'hazy', 'melancholic'].includes(m))) throw new Error(`Not a mood: ${line}`);
      song.moods = moods;
    }
    if (verb === 'love') { song.loved ??= today; delete song.skipped; }
    if (verb === 'unlove') delete song.loved;
    if (verb === 'renegade') { song.renegade ??= today; delete song.loved; }
    if (verb === 'forgive') delete song.renegade;
    if (verb === 'skip') song.skipped = today;
    if (verb === 'unskip') delete song.skipped;
  }
  done++;
}
await save('removed', removed); // first, because it decides what stays out of songs.json
await save('songs', data);
await save('bands', bands);
console.log(`${done} changes. ${data.songs.filter((s) => s.loved).length} songs on the wall.`);
