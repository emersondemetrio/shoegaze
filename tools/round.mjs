// One round over all our bands on MusicBrainz: who they are, their pages, their records, and the four main colors of each cover.
// It runs on GitHub (.github/workflows/round.yml), only on the branch "round", and writes round.json there. It goes on where it stopped.
// A band only counts when one of our songs is really theirs, because names are shared.
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { artistKey } from '../src/lib/catalog.js';

const LIMIT = Number(process.env.LIMIT) || Infinity, STOP = Date.now() + (Number(process.env.MINUTES) || 300) * 60000;
const ME = 'shoegaze.io/1.0 ( https://shoegaze.io )';
const fold = (t) => String(t ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const cut = (t) => t.replace(/\s*[([].*?[)\]]/g, '').trim() || t, bare = (t) => fold(cut(t)) || fold(t);
const esc = (t) => '"' + String(t).replace(/["\\]/g, ' ') + '"', nap = (ms) => new Promise((r) => setTimeout(r, ms));
const parts = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n)), late = () => Date.now() > STOP;
const S = { asked: 0, busy: 0 };
const X = await readFile('round.json', 'utf8').then(JSON.parse).catch(() => ({}));
for (const k of ['found', 'songs', 'info', 'pages', 'records', 'covers', 'done']) X[k] ??= {};
const keep = () => writeFile('round.json', JSON.stringify(X));

async function ask(path) {
  for (let k = 0; k < 25; k++) {
    const t = Date.now();
    try {
      const r = await fetch('https://musicbrainz.org/ws/2/' + path, { headers: { 'user-agent': ME, accept: 'application/json' }, signal: AbortSignal.timeout(40000) });
      if (r.ok) { const b = await r.json(); S.asked++; await nap(Math.max(0, 1100 - (Date.now() - t))); return b; }
      if (r.status !== 503 && r.status !== 429) { console.log('refused', r.status, path.slice(0, 90)); await nap(1100); return null; }
      S.busy++;
    } catch (e) { S.error = String(e); }
    await nap(Math.min(15000, 1500 + k * 900));
  }
  return null;
}
const search = (what, query, offset = 0) => ask(`${what}?fmt=json&limit=100&offset=${offset}&query=${encodeURIComponent(query)}`);
async function each(name, list, size, does) {
  const all = parts(list, size); let n = 0;
  for (const some of all) { if (late()) break; await does(some); if (++n % 25 === 0) { await keep(); console.log(name, n, 'of', all.length, S); } }
  await keep(); console.log(name, 'done', all.length, S);
}

const { songs } = JSON.parse(await readFile('public/data/songs.json', 'utf8')), bands = new Map();
for (const s of songs) {
  if (!s.artist || s.title === 'title unknown') continue;
  const k = artistKey(s.artist);
  if (!bands.has(k)) bands.set(k, { k, name: s.artist.replace(/\s+\(\d+\)$/, ''), songs: [] });
  bands.get(k).songs.push(s);
}
const ours = [...bands.values()].slice(0, LIMIT);

// 1. By song: a recording with our title, by a band with our name. What it came out on comes along.
const kind = (r) => { const g = r['release-group'] || {}; return g['secondary-types']?.length ? 9 : { Album: 0, EP: 1, Single: 2 }[g['primary-type']] ?? 5; };
await each('by song', ours.filter((b) => !X.done[b.k]), 8, async (some) => {
  const r = await search('recording', some.map((b) => `(artist:${esc(b.name)} AND recording:(${b.songs.slice(0, 6).map((s) => esc(cut(s.title))).join(' OR ')}))`).join(' OR '));
  if (!r) return;
  for (const x of r.recordings || []) for (const c of x['artist-credit'] || []) {
    const b = some.find((y) => y.k === artistKey(c.name) || y.k === artistKey(c.artist?.name || ''));
    const s = b?.songs.find((y) => bare(y.title) === bare(x.title)); if (!s) continue;
    const f = X.found[b.k] ??= {}; f[c.artist.id] = (f[c.artist.id] || 0) + 1;
    for (const o of x.releases || []) if (o['release-group'] && kind(o) < 9 && (!o.status || o.status === 'Official')) (X.songs[s.id] ??= []).push([o['release-group'].id, o['release-group'].title, kind(o), o.date?.slice(0, 4) || '', c.artist.id]);
  }
  for (const b of some) X.done[b.k] = 1;
});
const ids = [...new Set(Object.values(X.found).flatMap(Object.keys))];
// 2. Who they are.
await each('about them', ids.filter((i) => !X.info[i]), 50, async (some) => {
  for (const a of (await search('artist', some.map((i) => 'arid:' + i).join(' OR ')))?.artists || []) X.info[a.id] = { name: a.name, note: a.disambiguation, tags: (a.tags || []).filter((t) => t.count > 0).map((t) => t.name), place: [...new Set([a['begin-area']?.name, a.area?.name].filter(Boolean))].join(', '), from: a['life-span']?.begin?.slice(0, 4), to: a['life-span']?.end?.slice(0, 4), over: a['life-span']?.ended || undefined };
});
// 3. Their pages.
await each('their pages', ids.filter((i) => !X.pages[i]), 12, async (some) => {
  const mine = Object.fromEntries(some.map((i) => [i, []]));
  for (let o = 0; ; o += 100) {
    const r = await search('url', some.map((i) => `targetid:${esc(i)}`).join(' OR '), o);
    if (!r?.urls) return;
    for (const u of r.urls) for (const l of u['relation-list'] || []) for (const x of l.relations || []) mine[x.artist?.id]?.push([x.type, u.resource, x.ended ? 1 : 0]);
    if (r.count <= o + 100) break;
  }
  Object.assign(X.pages, mine);
});
// 4. Everything they released.
await each('their records', ids.filter((i) => !X.records[i]), 8, async (some) => {
  const mine = Object.fromEntries(some.map((i) => [i, []]));
  for (let o = 0; o < 1000; o += 100) {
    const r = await search('release-group', some.map((i) => 'arid:' + i).join(' OR '), o);
    if (!r?.['release-groups']) return;
    for (const g of r['release-groups']) for (const c of g['artist-credit'] || []) mine[c.artist?.id]?.push([g.id, g.title, g['primary-type'] || '', (g['first-release-date'] || '').slice(0, 4), (g['secondary-types'] || []).join(',')]);
    if (r.count <= o + 100) break;
  }
  Object.assign(X.records, mine);
});

// 5. Which record a song is on. With its album when we know it, or the first record of the band that has the song. Never a guess between two bands.
const SOUND = /shoegaz|dream ?pop|noise ?pop|space ?rock|post-?rock|indie|alternative|ethereal|slowcore|post-?punk|grunge|emo|nu ?gaze/i;
const who = (b) => {
  const all = Object.entries(X.found[b.k] || {}).map(([id, n]) => ({ id, n, sound: SOUND.test([X.info[id]?.note, ...(X.info[id]?.tags || [])].join(' ')) }));
  if (all.length < 2) return all[0]?.id;
  const good = all.filter((x) => x.sound); if (good.length === 1) return good[0].id;
  all.sort((x, y) => y.n - x.n); return !good.length && all[0].n > all[1].n * 2 ? all[0].id : undefined;
};
X.on = {}; X.band = {};
const strip = (t) => fold(cut(t)).replace(/\b(deluxe|remaster(ed)?|edition|version|expanded|anniversary|reissue|ep|lp|single)\b/g, '').trim();
for (const b of ours) {
  const id = who(b); if (!id) continue; X.band[b.k] = id;
  for (const s of b.songs) {
    const own = X.records[id] || [], by = s.album && own.find((g) => fold(g[1]) === fold(s.album)) || s.album && own.find((g) => strip(g[1]) && strip(g[1]) === strip(s.album));
    const heard = (X.songs[s.id] || []).filter((x) => x[4] === id).sort((p, q) => p[2] - q[2] || (p[3] || '9').localeCompare(q[3] || '9'))[0];
    const g = by ? by[0] : s.album ? null : heard?.[0]; if (g) X.on[s.id] = g;
  }
}
await keep();
console.log('bands', ours.length, 'found', Object.keys(X.found).length, 'sure', Object.keys(X.band).length, 'songs with a record', Object.keys(X.on).length, 'of', ours.reduce((n, b) => n + b.songs.length, 0));

// 6. The four colors of a cover, from dark to light. The picture itself is not kept.
const lin = (c) => ((c /= 255) > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92), f1 = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), g1 = (t) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
const lab = ([r, g, b]) => { [r, g, b] = [r, g, b].map(lin); const x = f1((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), y = f1(r * 0.2126 + g * 0.7152 + b * 0.0722), z = f1((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const rgb = ([L, a, b]) => { const y = (L + 16) / 116, x = g1(y + a / 500) * 0.95047, z = g1(y - b / 200) * 1.08883, Y = g1(y); return '#' + [x * 3.2406 - Y * 1.5372 - z * 0.4986, -x * 0.9689 + Y * 1.8758 + z * 0.0415, x * 0.0557 - Y * 0.204 + z * 1.057].map((v) => Math.round(255 * Math.max(0, Math.min(1, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))).toString(16).padStart(2, '0')).join(''); };
const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
export function fourOf(pixels) {
  const K = 10; let c = [pixels[pixels.length >> 1]], n;
  while (c.length < K) { let best = 0, at = 0; pixels.forEach((p, i) => { const d = Math.min(...c.map((x) => far(p, x))) * (0.6 + 0.4 * ((i * 7919 % 101) / 101)); if (d > best) { best = d; at = i; } }); c.push(pixels[at]); }
  for (let t = 0; t < 14; t++) { const sum = c.map(() => [0, 0, 0, 0]); for (const p of pixels) { let b = 0, bd = 1e9; c.forEach((x, i) => { const d = far(p, x); if (d < bd) { bd = d; b = i; } }); sum[b][0] += p[0]; sum[b][1] += p[1]; sum[b][2] += p[2]; sum[b][3]++; } n = sum.map((x) => x[3] / pixels.length); c = sum.map((x, i) => (x[3] ? [x[0] / x[3], x[1] / x[3], x[2] / x[3]] : c[i])); }
  const chroma = c.map((x) => Math.hypot(x[1], x[2])), vivid = c.some((_, i) => chroma[i] > 14 && n[i] > 0.008);
  const w = c.map((_, i) => (n[i] < 0.008 ? 0 : n[i] ** 0.38 * (vivid ? 0.35 + chroma[i] / 20 : 1))), pick = [w.indexOf(Math.max(...w))];
  while (pick.length < 4) { let best = -1, at = 0; c.forEach((x, i) => { if (pick.includes(i)) return; const v = w[i] * Math.min(45, ...pick.map((p) => far(x, c[p]))); if (v > best) { best = v; at = i; } }); pick.push(at); }
  const four = pick.map((i) => [...c[i]]).sort((p, q) => p[0] - q[0]), lo = four[0][0], hi = four[3][0], want = Math.max(hi - lo, 46), mid = Math.max(want / 2 + 6, Math.min(94 - want / 2, (lo + hi) / 2));
  for (const x of four) x[0] = mid + (x[0] - (lo + hi) / 2) * (want / Math.max(hi - lo, 1));
  for (let i = 1; i < 4; i++) four[i][0] = Math.max(four[i][0], four[i - 1][0] + 11);
  const over = Math.max(0, four[3][0] - 96); return four.map(([L, a, b]) => rgb([L - over, a, b])).join(' ');
}
async function cover(g) {
  for (let k = 0; k < 5; k++) try {
    const r = await fetch(`https://coverartarchive.org/release-group/${g}/front-250`, { headers: { 'user-agent': ME }, signal: AbortSignal.timeout(40000) });
    if (r.status === 404 || r.status === 400) return '';
    if (r.ok) { const { data } = await sharp(Buffer.from(await r.arrayBuffer())).flatten({ background: '#fff' }).resize(72, 72, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true }); const p = []; for (let i = 0; i < data.length; i += 3) p.push(lab([data[i], data[i + 1], data[i + 2]])); return fourOf(p); }
    await nap(3000 * (k + 1));
  } catch { await nap(2500 * (k + 1)); }
  return null;
}
await each('covers', [...new Set(Object.values(X.on))].filter((g) => X.covers[g] === undefined), 4, async (some) => { await Promise.all(some.map(async (g) => { const c = await cover(g); if (c !== null) X.covers[g] = c; })); });
console.log('records', new Set(Object.values(X.on)).size, 'with colors', Object.values(X.covers).filter(Boolean).length, 'songs with colors', Object.values(X.on).filter((g) => X.covers[g]).length);
