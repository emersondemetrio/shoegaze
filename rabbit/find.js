// Finds the free preview of a song: 30 seconds, on Deezer, and on Apple when Deezer has none. Only when band and title are right, because a wrong song is worse than none.
const fold = (x) => String(x ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const key = (x) => fold(x).replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, '');
// What people write after a title and is not the title.
const NOISE = /\b(official|video|audio|lyrics?|visuali[sz]er|remaster(ed)?( \d{4})?|\d{4} remaster(ed)?|hd|hq|single version|album version|original mix|bonus track|full (album|ep)|music video|mv)\b/gi;
const OTHER = /\b(live|remix|rmx|demo|cover|acoustic|instrumental|karaoke|reprise|session|sessions|edit|slowed|sped up|version|mix|tribute)\b/gi;
const kinds = (x) => new Set((fold(x).replace(NOISE, ' ').match(OTHER) || []).map((k) => k.replace('rmx', 'remix').replace('sessions', 'session')));
export const bare = (title) => String(title ?? '').replace(/\s*[([{][^)\]}]*[)\]}]/g, ' ').replace(/\s+(feat|ft)\.?\s.*$/i, '').replace(NOISE, ' ').replace(/\s+[-|]\s*$/, '').replace(/\s+/g, ' ').trim() || String(title ?? '');
const bandKey = (name) => key(String(name ?? '').replace(/\s*\(\d+\)$/, '').replace(/^the\s+/i, '')) || key(name) || fold(name);
function near(a, b) { // how alike two words are, 0 to 1
  if (a === b) return 1; if (!a || !b || Math.abs(a.length - b.length) > 3) return 0;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]))); row = next; }
  return 1 - row[b.length] / Math.max(a.length, b.length);
}
// Names in two alphabets ("nabeel - نبيل") and bands that play together ("A & B", "A, B") count by each of their parts.
const parts = (x) => [x, ...String(x).split(/\s+[-–/|]\s+|\s*[,;]\s*|\s+(?:&|and|x|feat\.?|ft\.?|with)\s+/i)].map((p) => p.trim()).filter(Boolean);
export const sameBand = (ours, theirs) => { const a = parts(ours).map(bandKey), b = parts(theirs).map(bandKey); return a[0] === b[0] ? 1 : a.some((x) => x.length > 2 && b.includes(x)) ? 0.97 : a[0].length > 6 ? near(a[0], b[0]) : 0; };
export function sameTitle(ours, theirs) {
  const a = kinds(ours), b = kinds(theirs); if ([...b].some((k) => !a.has(k)) || [...a].some((k) => ['remix', 'live', 'cover'].includes(k) && !b.has(k))) return 0;
  const x = key(bare(ours)) || fold(ours).trim(), y = key(bare(theirs)) || fold(theirs).trim();
  if (x === y) return 1;
  if (parts(ours).slice(1).some((p) => key(bare(p)).length > 2 && key(bare(p)) === y)) return 0.97;
  return Math.min(x.length, y.length) > 6 ? near(x, y) : 0;
}
// songs: [{ band, title, preview }]. One of the two has to be exact, and the other one nearly.
export function best(song, found) {
  let top = null, most = 0;
  for (const x of found) { if (!x.preview) continue; const b = sameBand(song.name, x.band), t = sameTitle(song.title, x.title); if (Math.max(b, t) < 0.97 || Math.min(b, t) < 0.86 || b + t <= most) continue; most = b + t; top = x; }
  return top;
}

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
export function finder({ deezer = 'https://api.deezer.com', apple = 'https://itunes.apple.com', slow = [130, 3300] } = {}) {
  const last = [0, 0];
  // Both say how fast one may ask: Deezer 50 times in 5 seconds, Apple about 20 times a minute.
  async function ask(site, url) {
    for (let i = 0; i < 4; i++) {
      await wait(Math.max(0, last[site] + slow[site] - Date.now())); last[site] = Date.now();
      const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'shoegaze.io rabbit (https://shoegaze.io)' } }).catch(() => null), x = r?.ok ? await r.json().catch(() => null) : null;
      if (x && !x.error) return x;
      if (x?.error && x.error.code !== 4) return x; // 4: too many questions
      await wait((slow[site] || 1) * 20 * (i + 1));
    }
    throw new Error('no answer from ' + new URL(url).host);
  }
  const fromDeezer = (x) => (x.data || []).map((t) => ({ band: t.artist?.name, title: t.title, preview: t.preview, from: 'deezer' }));
  return {
    async song(song) {
      const q = (x) => encodeURIComponent(x.replace(/"/g, ' ')), name = song.name, title = bare(song.title);
      for (const query of [`artist:"${name}" track:"${title}"`, `${name} ${title}`]) { const hit = best(song, fromDeezer(await ask(0, `${deezer}/search?limit=25&q=${q(query)}`))); if (hit) return hit; }
      const x = await ask(1, `${apple}/search?media=music&entity=song&limit=25&term=${q(`${name} ${title}`)}`);
      return best(song, (x.results || []).map((t) => ({ band: t.artistName, title: t.trackName, preview: t.previewUrl, from: 'apple' })));
    },
    // Another song of the band, for a band of which nothing else could be heard.
    async band(name) { return fromDeezer(await ask(0, `${deezer}/search?limit=25&q=${encodeURIComponent(`artist:"${name.replace(/"/g, ' ')}"`)}`)).find((x) => x.preview && sameBand(name, x.band) === 1 && !kinds(x.title).size) || null; },
    async bytes(url) { const r = await fetch(url, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('preview ' + r.status); const b = Buffer.from(await r.arrayBuffer()); if (b.length < 20000) throw new Error('preview too short'); return b; },
  };
}
