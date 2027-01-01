// A video that is a whole album, as its songs. A split is { v: the video, songs: [{ t: its second in the video, title }] }.
export const clock = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
export const seconds = (text) => { const m = String(text).trim().match(/^(?:(\d+):)?(\d{1,3}):([0-5]\d)$/); return m ? Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null; };

// Copied from YouTube, a time is often a link, and the first one is sometimes ":00".
export const tidy = (text) => String(text ?? '').replace(/\[([^\]]*)\]\(https?:[^)\s]*\)/g, '$1').replace(/https?:\/\/\S+/g, ' ').replace(/(?<![\d:]):(?=[0-5]\d(?!\d))/g, '0:');

// Reads a list as people write it: "0:00 Name", "01. Name [03:12]", "3:45 - 7:20 Name". Lines without a time are left out.
// Times that do not go up are how long each song is, so they are added up.
export function readList(text) {
  const out = [];
  for (const line of tidy(text).split('\n')) {
    const times = [...line.matchAll(/(?:\d+:)?\d{1,3}:[0-5]\d/g)].map((m) => m[0]);
    if (!times.length) continue;
    let title = line; for (const x of times) title = title.replace(x, ' ');
    title = title.replace(/[([]\s*[-–—~]?\s*[)\]]/g, ' ').replace(/^\s*(?:track\s*)?\d{1,2}\s*[.):-]\s+/i, '').replace(/^[\s\-–—|~.:,]+|[\s\-–—|~:,]+$/g, '').replace(/^\d{1,2}\s*[.)]\s+/, '').replace(/\s+/g, ' ').trim();
    out.push({ t: seconds(times[0]), title: title.slice(0, 200) || `part ${out.length + 1}` });
  }
  if (out.some((x, i) => i && x.t <= out[i - 1].t)) { let at = 0; for (const x of out) { const long = x.t; x.t = at; at += long; } }
  return out;
}

// The number of a song: always the same for the same name in the same album, so its stars stay when a time changes.
function number(text) {
  let h = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(text)) h = ((h ^ BigInt(byte)) * 0x100000001b3n) & 0xffffffffffffffffn;
  return h.toString(16).padStart(16, '0').slice(-10);
}
export const bare = (title) => title.replace(/\s*[([][^)\]]*\b(?:full|album|split|set|ep|lp)\b[^)\]]*[)\]]/gi, '').trim() || title;
export function songsOf(whole, split) {
  const video = whole.videos?.find((x) => x.v === split.v), used = new Map();
  if (!video) return [];
  const cuts = [...split.songs].sort((a, b) => a.t - b.t);
  return cuts.map(({ t, title }, i) => {
    const name = title.toLowerCase(), n = (used.get(name) || 0) + 1; used.set(name, n);
    return { ...whole, id: number(`${whole.id}:${name}:${n}`), title, album: whole.album || bare(whole.title), links: {}, embed: undefined, whole: whole.id, videos: [{ ...video, t, e: cuts[i + 1]?.t ?? video.e }], loved: undefined, grade: undefined, renegade: undefined };
  });
}

// Looks up which songs are on a record, and how long they are. MusicBrainz first, then iTunes. Gives [{ t, title }], the best match for the length of the video.
export async function lookUp(artist, title, length) {
  // MusicBrainz is often busy, so it is asked again.
  const get = async (url) => {
    for (let k = 0; k < 7; k++) {
      try { const r = await fetch(url, { signal: AbortSignal.timeout(12000) }); if (r.ok) return await r.json(); if (r.status !== 503 && r.status !== 429) return {}; } catch { /* once more */ }
      await new Promise((r) => setTimeout(r, 1300 + k * 400));
    }
    return {};
  };
  const quote = (x) => '"' + x.replace(/["\\]/g, ' ') + '"', name = bare(title), who = artist.replace(/\s+\(\d+\)$/, ''), found = [];
  const add = (songs) => { if (songs.length > 1 && songs.every((x) => x.long > 0)) found.push(songs); };
  const nap = () => new Promise((r) => setTimeout(r, 1100)); // one question a second
  const { releases = [] } = await get(`https://musicbrainz.org/ws/2/release?fmt=json&limit=10&query=${encodeURIComponent(`release:${quote(name)} AND artist:${quote(who)}`)}`);
  for (const x of releases.filter((r) => r.score > 70).slice(0, 4)) {
    await nap();
    const full = await get(`https://musicbrainz.org/ws/2/release/${x.id}?fmt=json&inc=recordings`);
    add((full.media || []).flatMap((m) => m.tracks || []).map((t) => ({ title: t.title, long: (t.length || t.recording?.length || 0) / 1000 })));
  }
  if (!found.length) {
    const { results = [] } = await get(`https://itunes.apple.com/search?entity=album&limit=5&term=${encodeURIComponent(`${who} ${name}`)}`);
    const same = (a, b) => a.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').includes(b.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
    for (const x of results.filter((r) => same(r.collectionName || '', name) && same(r.artistName || '', who)).slice(0, 2)) {
      const { results: all = [] } = await get(`https://itunes.apple.com/lookup?entity=song&id=${x.collectionId}`);
      add(all.filter((t) => t.wrapperType === 'track').sort((a, b) => a.discNumber - b.discNumber || a.trackNumber - b.trackNumber).map((t) => ({ title: t.trackName, long: t.trackTimeMillis / 1000 })));
    }
  }
  const total = (songs) => songs.reduce((n, x) => n + x.long, 0);
  const best = found.sort((a, b) => Math.abs(total(a) - length) - Math.abs(total(b) - length))[0];
  if (!best) return null;
  let at = 0;
  return { songs: best.map(({ title: t, long }) => { const x = { t: Math.round(at), title: t }; at += long; return x; }).filter((x) => !length || x.t < length - 5), long: total(best) };
}
