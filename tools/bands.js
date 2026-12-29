// Asks MusicBrainz about every band: where they are from, when they played, and their own pages.
// A band only counts when one of our songs is really theirs, because names are shared (there are many called Fawn).
// It runs in a browser, on emerson.run, because MusicBrainz is slow and does not mind. On demand, about an hour:
//   const code = await (await fetch('https://raw.githubusercontent.com/emersondemetrio/shoegaze/main/tools/bands.js')).text();
//   const w = new Worker(URL.createObjectURL(new Blob([code]))); w.onmessage = (e) => console.log(e.data); w.postMessage('how far');
// It keeps what it has in IndexedDB "bands-mb", so it goes on where it stopped. tools/bands.mjs reads the export.
const fold = (t) => String(t ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const key = (a) => fold(a).replaceAll(' ', '') || a;
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const cut = (t) => t.replace(/\s*[([].*?[)\]]/g, '') || t;
const bare = (t) => fold(cut(t)) || fold(t);
const esc = (t) => '"' + t.replace(/["\\]/g, ' ') + '"';
const parts = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const S = { step: 'start', n: 0, of: 0, answers: 0, busy: 0, began: Date.now() };

const ask = (what, query, offset = 0) => one(`${what}?fmt=json&limit=100&offset=${offset}&query=${encodeURIComponent(query)}`);
async function one(path) {
  const url = 'https://musicbrainz.org/ws/2/' + path;
  for (let k = 0; k < 80; k++) {
    const t = Date.now();
    try {
      const r = await fetch(url);
      if (r.ok) { const b = await r.json(); S.answers++; await nap(Math.max(0, 1100 - (Date.now() - t))); return b; }
      if (r.status !== 503 && r.status !== 429) { S.refused = r.status; await nap(1100); return {}; }
      S.busy++;
    } catch (e) { S.error = String(e); }
    await nap(Math.min(6000, 1300 + k * 300));
  }
  return {};
}

let db;
const open = () => new Promise((ok, no) => { const q = indexedDB.open('bands-mb', 1); q.onupgradeneeded = () => q.result.createObjectStore('x'); q.onsuccess = () => ok(q.result); q.onerror = no; });
const put = (k, v) => new Promise((ok) => { const t = db.transaction('x', 'readwrite'); t.objectStore('x').put(v, k); t.oncomplete = ok; });
const get = (k) => new Promise((ok) => { const q = db.transaction('x').objectStore('x').get(k); q.onsuccess = () => ok(q.result); });

onmessage = async (e) => {
  if (e.data !== 'export') { postMessage({ ...S, minutes: Math.round((Date.now() - S.began) / 6000) / 10 }); return; }
  postMessage({ found, cand, info, urls, records, people });
};
let found = {}, cand = {}, info = {}, urls = {}, records = {}, people = {};
async function each(step, list, size, does) {
  const some = parts(list, size);
  Object.assign(S, { step, n: 0, of: some.length });
  for (const g of some) { await does(g); S.n++; if (S.n % 5 === 0) await keep(); }
  await keep();
}
let doneA, doneB;
const keep = async () => { for (const [k, v] of Object.entries({ found, cand, info, urls, records, people, doneA: [...doneA], doneB: [...doneB] })) await put(k, v); };

(async () => {
  db = await open();
  [found, cand, info, urls, records, people] = await Promise.all(['found', 'cand', 'info', 'urls', 'records', 'people'].map(async (k) => (await get(k)) || {}));
  doneA = new Set(await get('doneA')); doneB = new Set(await get('doneB'));
  const { songs } = await (await fetch('https://emerson.run/shoegaze/data/songs.json')).json(), bands = new Map();
  for (const s of songs) {
    if (!s.artist) continue;
    const k = key(s.artist);
    if (!bands.has(k)) bands.set(k, { k, name: s.artist.replace(/\s+\(\d+\)$/, ''), titles: [] });
    bands.get(k).titles.push(s.title);
    if (s.loved) bands.get(k).star = true;
  }
  const all = [...bands.values()];
  // 1. By song: a recording with our title, by a band with our name.
  await each('by song', all.filter((b) => !doneA.has(b.k)), 16, async (g) => {
    const r = await ask('recording', g.map((b) => `(artist:${esc(b.name)} AND (${b.titles.slice(0, 2).map((t) => 'recording:' + esc(cut(t))).join(' OR ')}))`).join(' OR '));
    for (const x of r.recordings || []) for (const c of x['artist-credit'] || []) {
      const b = g.find((y) => y.k === key(c.name) || y.k === key(c.artist?.name));
      if (b?.titles.some((t) => bare(t) === bare(x.title))) { const f = found[b.k] ??= {}; f[c.artist.id] = (f[c.artist.id] || 0) + 1; }
    }
    for (const b of g) if (r.recordings) doneA.add(b.k);
    S.bands = Object.keys(found).length;
  });
  // 2. The rest by name. These are guesses.
  await each('by name', all.filter((b) => !found[b.k] && !doneB.has(b.k)), 16, async (g) => {
    const r = await ask('artist', g.map((b) => 'artist:' + esc(b.name)).join(' OR '));
    for (const a of r.artists || []) {
      const b = g.find((y) => y.k === key(a.name));
      if (b) { const c = cand[b.k] ??= []; if (!c.includes(a.id)) c.push(a.id); info[a.id] = a; }
    }
    for (const b of g) if (r.artists) doneB.add(b.k);
    S.guesses = Object.keys(cand).length;
  });
  // 3. Where and when.
  await each('about them', [...new Set(Object.values(found).flatMap(Object.keys))].filter((i) => !info[i]), 40, async (g) => {
    for (const a of (await ask('artist', g.map((i) => 'arid:' + i).join(' OR '))).artists || []) info[a.id] = a;
  });
  // 4. Their pages.
  const ids = [...new Set([...Object.values(found).flatMap(Object.keys), ...Object.values(cand).filter((c) => c.length < 4).flat()])].filter((i) => !urls[i]);
  await each('their pages', ids, 12, async (g) => {
    const mine = Object.fromEntries(g.map((i) => [i, []]));
    for (let o = 0; ; o += 100) {
      const r = await ask('url', g.map((i) => `targetid:"${i}"`).join(' OR '), o);
      if (!r.urls) return;
      for (const u of r.urls) for (const l of u['relation-list'] || []) for (const x of l.relations || []) mine[x.artist?.id]?.push([x.type, u.resource, !!x.ended]);
      if (r.count <= o + 100) break;
    }
    Object.assign(urls, mine);
    S.pages = Object.values(urls).filter((x) => x.length).length;
  });
  // 5. Everything they released.
  await each('their records', [...new Set(Object.values(found).flatMap(Object.keys))].filter((i) => !records[i]), 8, async (g) => {
    const mine = Object.fromEntries(g.map((i) => [i, []]));
    for (let o = 0; ; o += 100) {
      const r = await ask('release-group', g.map((i) => 'arid:' + i).join(' OR '), o);
      const list = r['release-groups'];
      if (!list) return;
      for (const x of list) for (const c of x['artist-credit'] || []) mine[c.artist?.id]?.push([x.title, x['primary-type'] || '', (x['first-release-date'] || '').slice(0, 4), (x['secondary-types'] || []).join(',')]);
      if (r.count <= o + 100) break;
    }
    Object.assign(records, mine);
  });
  // 6. Who else they play with. One question per band, so only for bands with two songs here, or a star.
  const close = all.filter((b) => found[b.k] && (b.titles.length > 1 || b.star)).flatMap((b) => Object.keys(found[b.k])).filter((i) => !people[i]);
  await each('their people', close, 1, async ([i]) => {
    const r = await one(`artist/${i}?fmt=json&inc=artist-rels`);
    if (r.relations) people[i] = r.relations.filter((x) => x.artist).map((x) => [x.type, x.direction, x.artist.id, x.artist.name]);
  });
  S.step = 'done';
})().catch((e) => { S.step = 'broke'; S.error = String(e.stack || e); });
