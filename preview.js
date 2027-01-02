// What a link is about: a title, a text and a picture for every page. It knows the songs from the site's own data files,
// and asks the database for what changes: favorites, grades and playlists. Without the database it goes on with the files.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import { beside } from './beside.js';
const { makeCatalog, artistKey } = await import(beside('catalog.js'));

const SITE = 'https://shoegaze.io/', TEXT = 'All the shoegaze you ever needed.';
const count = (n, what = 'song') => `${n.toLocaleString('en')} ${n === 1 ? what : what + 's'}`;
const safe = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function previews(root, index, db) {
  const read = (name) => JSON.parse(readFileSync(join(root, 'data', name + '.json')));
  const places = read('bands'), photo = readFileSync(join(root, 'card.jpg')); // the home page has a real photo
  let all, byId, volumes, bands, lists, wholes, expand, known, mineIds, made;
  // Again when an album was split into its songs, or is one again.
  function build(songs, added = []) {
    const splits = Object.fromEntries(Object.entries(songs).filter(([, x]) => x.split).map(([id, x]) => [id, x.split])), now = JSON.stringify([splits, added]);
    if (now === known) return;
    known = now;
    made = makeCatalog(['songs', 'links', 'playlists', 'mine', 'moods', 'covers'].map(read), [], {}, [], splits, added);
    ({ all, byId, volumes, wholes, expand } = made);
    bands = new Map([...made.artists.values()].map((a) => [a.n, a])); lists = new Map([...volumes, ...made.mine].map((p) => [p.n, p])); mineIds = new Set(made.mine.map((p) => p.n));
  }
  build({});

  // The admin's side of the database, which everybody sees on the site. Asked again after five minutes.
  let wall = { songs: {}, bands: {}, lists: {} }, asked = 0, asking;
  async function fresh() {
    if (Date.now() - asked < 300000) return;
    asking ??= fetch(db + '/api/shoegaze/wall', { signal: AbortSignal.timeout(2500) }).then((r) => (r.ok ? r.json() : null)).then((x) => { if (x?.songs) { build(x.songs, x.added); wall = { bands: {}, lists: {}, ...x }; } })
      .catch(() => {}).finally(() => { asked = Date.now(); asking = null; });
    await asking;
  }
  const names = (songs) => { const some = [...new Set(songs.map((s) => s.name))]; return some.slice(0, 4).join(', ') + (some.length > 4 ? ' and more' : ''); };
  const listed = (name, songs, paint, mood) => ({ title: name, text: songs.length ? `${count(songs.length)}: ${names(songs)}` : TEXT, card: { name, sub: count(songs.length), paint, mood } });
  const gone = (s) => !!wall.songs[s.id]?.gone;
  // How a liner note begins, as much as a preview shows. Nothing when there is none.
  const noted = (at) => {
    const text = (wall.stories?.[at]?.text || '').replace(/\s+/g, ' ').trim();
    return text.length <= 220 ? text : text.slice(0, 220).replace(/\s+\S*$/, '').replace(/[,;:.]$/, '') + '…';
  };

  // People and what they opened (/@name). Only the last ones are kept, for a minute.
  const people = new Map(), unsure = new Set();
  async function meet(at) {
    if (at[0] !== '@') return;
    const name = at.slice(1).split('/')[0].toLowerCase(), old = people.get(name);
    if (old && Date.now() - old.asked < 60000) return;
    // No answer is not the same as nobody: then the last answer stays, and without one it is asked again. WhatsApp asks once and keeps what it gets.
    let who;
    for (let i = 0; i < 3 && who === undefined; i++) {
      who = await fetch(db + '/api/shoegaze/person', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }), signal: AbortSignal.timeout(2500) }).then((r) => (r.ok ? r.json() : r.status === 404 ? null : undefined)).catch(() => undefined);
      if (who === undefined && i < 2) await new Promise((r) => { setTimeout(r, 700); });
    }
    if (who === undefined) { if (!old) unsure.add(name); return; }
    unsure.delete(name); people.delete(name); people.set(name, { asked: Date.now(), who });
    if (people.size > 500) people.delete(people.keys().next().value);
  }
  function about(at) {
    if (at[0] === '@') {
      const [name, id] = at.slice(1).toLowerCase().split('/'), who = people.get(name)?.who;
      if (!who) return unsure.has(name) ? { title: `@${name}`, text: TEXT, card: { name, over: 'shoegazer', paint: 'you ' + name, person: [] } } : null;
      // The admin's first playlists are not in the database. They are on the page until they are taken off, like on the site (lists.svelte.js).
      if (who.admin) who.lists = [...lists.values()].filter((l) => mineIds.has(l.n) && !l.mix && !l.imported && !wall.lists[l.n]?.gone && wall.lists[l.n]?.open === undefined).map((l) => ({ id: l.n, name: wall.lists[l.n]?.name || l.name, songs: wall.lists[l.n]?.songs || l.ids, first: true })).concat(who.lists.filter((l) => !l.first));
      const songs = (ids) => expand(ids).map((x) => byId.get(x)).filter((s) => s && !gone(s)), list = id === 'favorites' ? who.stars && { name: 'Favorites', songs: who.stars } : id && who.lists.find((l) => l.id === id);
      if (list) { const x = listed(list.name, songs(list.songs), `list ${at}`); return { ...x, title: `${list.name} by @${who.name}` }; }
      const loved = songs(who.stars || []), made = who.lists.filter((l) => songs(l.songs).length).length, notes = who.admin ? Object.keys(wall.stories || {}).length : 0;
      const has = [made && count(made, 'playlist'), loved.length && count(loved.length, 'favorite')].filter(Boolean).join(', ');
      // Their own sky, their picture, and the covers of the last songs they loved, one per band.
      const faces = [...new Map([...loved].reverse().map((s) => [s.name, s])).values()].reverse().slice(0, 4).map((s) => [s.artist, s.cover]), sky = [undefined, 'hazy', 'colorful', 'melancholic', 'dark'][[...who.name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % 5];
      return { title: `@${who.name}`, text: [[has, notes && count(notes, 'liner note')].filter(Boolean).join(', '), loved.length && names(loved)].filter(Boolean).join('. ') || TEXT, card: { name: who.name, sub: has || undefined, over: 'shoegazer', paint: 'you ' + who.name, mood: sky, person: faces } };
    }
    if (at.startsWith('s/')) {
      const whole = wholes.get(at.slice(2)), s = whole ? { ...whole, year: whole.year } : byId.get(at.slice(2)); if (!s || gone(s)) return null;
      const from = s.album && s.album !== s.title ? `from ${s.album}` : '';
      return { title: `${s.title} by ${s.name}`, text: noted('s/' + s.id) || [from, s.year].filter(Boolean).join(', ') || TEXT, card: { name: s.title, sub: s.name, on: s.name, paint: s.artist, look: s.cover } };
    }
    if (at.startsWith('a/')) {
      const a = bands.get(at); if (!a) return null;
      const place = places[artistKey(a.songs[0].artist)]?.place;
      return { title: a.name, text: noted('b/' + a.songs[0].by) || [place, count(a.songs.length)].filter(Boolean).join('. '), card: { name: a.name, sub: place || count(a.songs.length), paint: a.songs[0].artist, look: a.songs[0].bandCover } };
    }
    const here = all.filter((s) => !gone(s)), saved = wall.lists[at], list = lists.get(at);
    if (saved?.gone) return null;
    if (saved || list) {
      const songs = expand(saved?.songs || list.ids).map((id) => byId.get(id)).filter((s) => s && !gone(s));
      return listed(saved?.name || list.name, songs, 'list ' + (list?.was || at));
    }
    const has = (what) => here.filter((s) => wall.songs[s.id]?.[what]).sort((a, b) => (wall.songs[a.id][what] < wall.songs[b.id][what] ? 1 : -1));
    if (at === 'favorites' || at === 'editorial') return listed('Favorites', has('star'), 'list favorites');
    if (at === 'best') return listed('Best Songs', has('grade'), 'list best');
    if (['colorful', 'dark', 'dreamy', 'electronic', 'hazy', 'melancholic'].includes(at)) return listed(at[0].toUpperCase() + at.slice(1), here.filter((s) => (wall.songs[s.id]?.moods || s.guess).includes(at)), 'list ' + at, at);
    if (at === 'just-added') return listed('Just Added', made.latest.filter((s) => !gone(s)).slice(0, 100), 'list just-added');
    if (at.startsWith('like/')) { const s = byId.get(at.slice(5)); return s && !gone(s) ? { title: `Like ${s.title}`, text: `Songs that sound like ${s.title} by ${s.name}`, card: { name: `Like ${s.title}`, sub: s.name, on: s.name, paint: s.artist, look: s.cover } } : null; }
    if (at === 'records') return { title: 'Records', text: TEXT, card: { name: 'Records', sub: 'A record of records', paint: 'list 98' } };
    if (at === 'search') return { title: 'Search', text: `${count(here.length)}, ${count(bands.size, 'band')}`, card: { name: 'Search', sub: count(here.length), paint: 'list sim' } };
    if (at === 'all') return { title: 'All Songs', text: count(here.length), card: { name: 'All Songs', sub: count(here.length), paint: 'list all' } };
    const letter = /^book\/([a-z])$/.exec(at)?.[1].toUpperCase();
    if (at === 'book' || at.startsWith('book/')) return { title: letter ? `${letter} in the Yellow Book` : 'The Yellow Book', text: 'Every shoegaze band out there, from A to Z.', card: { name: letter || 'The Yellow Book', ...(letter && { over: 'The Yellow Book' }), sub: 'Every band, from A to Z', paint: 'list book', look: '#3a2406 #94650f #d9a92c #f2d06a' } };
    if (at === 'bands') return { title: 'Bands', text: count(bands.size, 'band'), card: { name: 'Bands', sub: count(bands.size, 'band'), paint: 'list bands' } };
    if (at === 'compilations') return { title: 'Compilations', text: count(volumes.length, 'compilation'), card: { name: 'Compilations', sub: String(volumes.length), paint: 'list 98' } };
    if (at === 'library') return { title: 'Playlists', text: 'shoegaze playlists', card: { name: 'Playlists', paint: 'list y6h8' } };
    if (at === 'changelog') return { title: 'Changelog', text: 'A record of this record of records.', card: { name: 'Changelog', sub: TEXT, paint: 'list day 4' } };
    if (at === 'about') return { title: 'About', text: "Underground doesn't mean unknown.", card: { name: 'About', sub: TEXT, paint: 'list about' } };
    if (at === 'art') return { title: 'Shoegaze yourself', text: 'shoegaze filters for your photo', card: { name: 'Shoegaze yourself', sub: 'shoegaze filters for your photo', paint: 'list art' } };
    return null;
  }
  const home = { title: 'Shoegaze', text: 'A record of records. ' + TEXT, card: { name: 'shoegaze', sub: TEXT, paint: 'list all' } };

  /* ---------- pictures: one at a time, in a thread of their own. The last ones are kept. ---------- */
  let worker, id = 0;
  const waiting = new Map(), kept = new Map();
  function thread() {
    worker = new Worker(new URL('./card.js', import.meta.url)); worker.unref();
    worker.on('message', (x) => { waiting.get(x.id)?.(x.picture && Buffer.from(x.picture)); waiting.delete(x.id); });
    worker.on('error', (error) => { console.error('no pictures', error); worker = null; for (const done of waiting.values()) done(null); waiting.clear(); });
  }
  function draw(card) {
    const key = JSON.stringify(card);
    if (kept.has(key)) { const p = kept.get(key); kept.delete(key); kept.set(key, p); return p; }
    if (waiting.size > 40) return Promise.resolve(null); // somebody asks for all of them at once
    if (!worker) thread();
    const n = ++id, p = new Promise((done) => { waiting.set(n, done); });
    worker.ref(); worker.postMessage({ id: n, about: card });
    kept.set(key, p); p.then((picture) => { if (!picture) kept.delete(key); if (!waiting.size) worker?.unref(); });
    if (kept.size > 250) kept.delete(kept.keys().next().value);
    return p;
  }

  // /emerson is /@emerson, when nothing else has that name.
  async function find(at) {
    await Promise.all([fresh(), meet(at)]);
    const x = at ? about(at) : null;
    if (x || !/^[\w-]{3,20}$/.test(at)) return [x, at];
    await meet('@' + at);
    return [about('@' + at), '@' + at.toLowerCase()];
  }
  // Another picture has another address, so nobody shows the old one.
  const stamp = (card) => createHash('sha1').update(JSON.stringify(card)).digest('hex').slice(0, 8);
  const plain = index.replace(/<script id="base">.*?<\/script>/, '<base href="/">');
  return {
    // Anything that looks like a page. The site itself knows what to do with the ones it does not have.
    isPage: (at) => /^(?:(?:s|a|like|artist)\/[^/]{1,200}|book\/(?:[a-z]|other)|@[\w-]{3,20}(?:\/[0-9a-z]{4,12})?|[\w-]{1,40})$/.test(at),
    async html(at) {
      const [known, where] = await find(at), x = known || home, page = known ? where : '';
      const tags = [`<meta name="description" content="${safe(x.text)}">`, ...Object.entries({ type: 'website', site_name: 'Shoegaze', title: x.title, description: x.text, url: SITE + page, image: `${SITE}card/${page || 'home'}.jpg${x === home ? '' : '?' + stamp(x.card)}`, 'image:width': 1200, 'image:height': 630 })
        .map(([k, v]) => `<meta property="og:${k}" content="${safe(v)}">`), '<meta name="twitter:card" content="summary_large_image">', `<link rel="canonical" href="${SITE + page}">`].join('\n');
      return plain.replace(/<!--about-->[^]*?<!--\/about-->/, () => tags).replace(/<title>.*?<\/title>/, () => `<title>${x === home ? 'Shoegaze' : safe(x.title) + ' | Shoegaze'}</title>`);
    },
    async picture(at) { if (at === 'home') return photo; const [x] = await find(at); return x && draw(x.card); },
  };
}
