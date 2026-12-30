<script>
  import { onMount, untrack } from 'svelte';
  import Crate from './lib/Crate.svelte';
  import Icon from './lib/Icon.svelte';
  import Bar from './lib/Bar.svelte';
  import Menu from './lib/Menu.svelte';
  import Rate from './lib/Rate.svelte';
  import Search from './lib/Search.svelte';
  import Missing from './lib/Missing.svelte';
  import View from './lib/View.svelte';
  import Top from './lib/Top.svelte';
  import Home from './lib/Home.svelte';
  import List from './lib/List.svelte';
  import Bands from './lib/Bands.svelte';
  import Song from './lib/Song.svelte';
  import Band from './lib/Band.svelte';
  import Works from './lib/Works.svelte';
  import Sky from './lib/Sky.svelte';
  import Art from './lib/Art.svelte';
  import { Player } from './lib/player.svelte.js';
  import { SAME, tiny, bandLink, songLink } from './lib/catalog.js';
  import { unsavedBands, settleBands, bandLines, bandsChanged, everyFollow, wakeBands } from './lib/bands.svelte.js';
  import { mediaKeys } from './lib/keys.svelte.js';
  import { MOODS, RARE, moodsOf, oddsOf, loved, gradeOf, unsaved, settle, everything, asLines, lovedThere, gradeThere, renegade, sendAway, forgive, removed, takeOut, marksOf, putBack } from './lib/marks.svelte.js';
  import { countPlays, mostPlayed, neverFinished, said, starts } from './lib/plays.svelte.js';
  import { account, startAccount, save } from './lib/account.svelte.js';
  import { SERVER, me } from './lib/wall.svelte.js';
  import Account from './lib/Account.svelte';
  import Colors from './lib/Colors.svelte';
  import Join from './lib/Join.svelte';
  import AddLink from './lib/AddLink.svelte';
  import PHome from './phone/Home.svelte';
  import PLibrary from './phone/Library.svelte';
  import PList from './phone/List.svelte';
  import PSearch from './phone/Search.svelte';
  import PFull from './phone/Full.svelte';
  import PFoot from './phone/Foot.svelte';
  import PSheet from './phone/Sheet.svelte';
  import './phone/phone.css';
  import { phone } from './lib/phone.svelte.js';
  import { need, ask } from './lib/join.svelte.js';
  import { startLists, siteLists, ownLists, makeList, throwAway, bringBack, wantList, unsavedLists, settleLists } from './lib/lists.svelte.js';
  import { aboutBand, homesOfBand } from './lib/bands.svelte.js';
  import { store } from './lib/store.js';
  import { follow, rabbit, wake } from './lib/rabbit.svelte.js';

  let { catalog } = $props();
  // svelte-ignore state_referenced_locally
  const { all, missing, byId, artists, volumes, blocked, gone } = catalog;
  // svelte-ignore state_referenced_locally
  startLists(catalog);
  const mine = $derived([...ownLists(), ...siteLists()]); // every playlist that is not a compilation
  const player = new Player(blocked);
  countPlays(player);

  player.repeat = store.get('repeat') === 'on';
  player.shuffle = { on: 'all', all: 'all', list: 'list' }[store.get('shuffle')] || ''; // it was only on or off before
  player.dice = store.get('dice') === 'on';
  player.similar = store.get('similar') === 'on' && !player.shuffle;
  const flip = (what) => {
    player[what] = !player[what]; store.set(what, player[what] ? 'on' : 'off');
    // Random and the rabbit both choose the next song, so only one of them can be on.
    if (what !== 'similar') return;
    if (player.similar) { if (player.shuffle) random(''); dig(); } else climbOut();
  };

  // Random has three states: '' plays in order, 'list' stays in the playlist, 'all' takes any song from any playlist. None of them ever stops.
  // Random and the rabbit both choose the next song, so only one of them can be on.
  function random(to) {
    player.shuffle = to; store.set('shuffle', to || 'off');
    if (to && player.similar) flip('similar');
  }
  const nextRandom = () => {
    random({ '': 'list', list: 'all', all: '' }[player.shuffle]);
    player.say({ '': 'random is off', list: 'random in this playlist', all: 'random in all playlists' }[player.shuffle]);
  };

  /* ---------- lists ---------- */
  const here = () => all.filter((s) => !removed(s));
  const guest = () => me.who === 'guest';
  const byStar = (star) => here().filter(star).sort((a, b) => star(b).localeCompare(star(a)));
  const byGrade = (grade, star) => here().filter(grade).sort((a, b) => grade(b) - grade(a) || !!star(b) - !!star(a) || a.key.localeCompare(b.key, 'en'));
  // Emerson's favorites are the site's. Who has an account starts with a copy, and changes only that.
  const favorites = { n: 'favorites', icon: 'starred', videos: [], empty: 'star a song to add it', get name() { return guest() ? 'Favorites (editorial)' : 'Favorites'; },
    get songs() { return byStar(guest() ? lovedThere : loved); } };
  const editorial = { n: 'editorial', icon: 'starred', name: 'Favorites (editorial)', videos: [], empty: 'nothing yet', get songs() { return byStar(lovedThere); } };
  const best = { n: 'best', icon: 'rank', videos: [], empty: 'grade a song to add it', get name() { return guest() ? 'Best songs (editorial)' : 'Best songs'; },
    get songs() { return guest() ? byGrade(gradeThere, lovedThere) : byGrade(gradeOf, loved); } };
  const renegades = { n: 'renegade', icon: 'noped', name: 'Renegade Shoegaze', videos: [], empty: 'thumbs down a song to add it',
    get songs() { return here().filter(renegade).sort((a, b) => renegade(b).localeCompare(renegade(a))); } };
  const most = { n: 'most-played', icon: 'plays', name: 'Most played', videos: [], empty: 'songs you play show up here', note: said,
    get songs() { return mostPlayed(here()); } };
  const never = { n: 'never-finished', icon: 'unplayed', name: 'Never finished', videos: [], empty: 'songs you start 3 times and never finish show up here', note: starts,
    get songs() { return neverFinished(here()); } };
  const own = $derived([favorites, ...(me.who === 'member' ? [editorial] : []), best, most, never, ...(guest() ? [] : [renegades])]);
  // The songs you add yourself come first.
  const moods = MOODS.map((m) => ({ n: m, name: m[0].toUpperCase() + m.slice(1), mood: m, videos: [], empty: "set this mood on a song's page to add it",
    get songs() { return here().filter((s) => moodsOf(s).includes(m)).sort((a, b) => a.turn - b.turn); } }));
  const unfound = { n: 'to-find', name: 'Songs to find', videos: [], songs: missing };
  const everySong = new Map([...byId, ...[...missing, ...gone].map((s) => [s.id, s])]);
  const bands = new Map([...artists.values()].map((a) => [a.n, a]));
  // Links to a band that turned out to be the same as another one.
  const moved = {};
  for (const [old, key] of Object.entries(SAME)) if (artists.has(key)) { bands.set('a/' + tiny(old), artists.get(key)); moved['artist/' + old] = artists.get(key); }
  const find = (n) => (n?.startsWith('like/') ? burrow(byId.get(n.slice(5))) : n?.startsWith('a/') ? bands.get(n) : n === 'editorial' ? editorial : n?.startsWith('artist/') ? artists.get(n.slice(7)) || moved[n] : [...own, ...moods, unfound, ...mine, ...volumes].find((p) => p.n === n || p.was === n));
  const homesOf = (s) => [...volumes, ...mine].filter((p) => p.songs.includes(s));
  const every = $derived([...artists.values()].filter((a) => a.songs.some((s) => player.playable(s))).sort((a, b) => a.songs[0].key.localeCompare(b.songs[0].key, 'en')));
  const playable = (songs) => songs.filter((s) => player.playable(s));

  /* ---------- pages ----------
     One rule everywhere: a cover plays, a name takes you there. The page goes where the music goes (View.svelte).
       #            home            #90, #2e7q, #favorites, #all, #like/ID   a list
       #bands       every band      #a/ID   a band      #s/ID                                    a song
       #records     what plays, as records                    #art           shoegaze yourself */
  let page = $state.raw({ kind: 'home', at: '' });
  let menu, search, rate;
  let view = $state();
  function read(asked) {
    if (!asked) return { kind: 'home', at: '' };
    if (phone.on && ['library', 'bands', 'compilations'].includes(asked)) return { kind: 'library', at: asked };
    if (phone.on && asked === 'search') return { kind: asked, at: asked };
    if (asked === 'art' || asked === 'records' || asked === 'bands') return { kind: asked, at: asked };
    if (asked === 'account' || asked === 'admin' || asked === 'signin' || asked.startsWith('sync')) return { kind: 'account', at: 'account' };
    if (asked === 'all') return { kind: 'list', at: asked, list: null };
    if (asked.startsWith('s/')) { const song = byId.get(asked.slice(2)); return song && !removed(song) ? { kind: 'song', at: asked, song } : { kind: 'home', at: '' }; }
    // A link into a rabbit hole: the sounds have to be here first.
    if (asked.startsWith('like/') && !rabbit.ready && !rabbit.failed) { wake().then(() => { if (decodeURIComponent(location.hash.slice(1)) === asked) view.open(); }); return { kind: 'wait', at: asked }; }
    const list = find(asked);
    if (!list) return { kind: 'home', at: '' };
    // An old, long link gets its short name.
    if (list.n !== asked) history.replaceState(null, '', '#' + list.n);
    return { kind: list.artist ? 'band' : list === unfound ? 'tofind' : 'list', at: list.n, list };
  }
  const list = $derived(page.list ?? null), art = $derived(page.kind === 'art'), records = $derived(page.kind === 'records'), band = $derived(page.kind === 'band' ? page.list : null);
  $effect(() => { if (band) { wakeBands(); wake(); } });

  // A link holds about 250 changes. The rest shows up again after the first ones are saved.
  const wall = (lines) => `https://github.com/emersondemetrio/shoegaze.io/issues/new?title=wall&body=${encodeURIComponent(lines.join('\n'))}`;
  // Your changes go to the database by themselves.
  const admin = $derived(account.admin), news = $derived({ songs: unsaved(everySong), bands: unsavedBands(), lists: unsavedLists() });
  const size = $derived(Object.values(news).reduce((n, x) => n + Object.keys(x).length, 0));
  startAccount({
    names: (ids) => Object.fromEntries(ids.filter((id) => everySong.has(id)).map((id) => [id, `${everySong.get(id).artist} - ${everySong.get(id).title}`])),
    all: async () => { await wakeBands(); return { songs: everything([...everySong.values()]), bands: everyFollow() }; },
    news: async () => { if (bandsChanged()) await wakeBands(); return $state.snapshot(news); },
    done: () => { settle(everySong); settleBands(); settleLists(); },
  });
  let soon;
  $effect(() => { if (account.token && size) { clearTimeout(soon); soon = setTimeout(save, 600); } });
  const changes = $derived(SERVER ? (account.token && account.late ? Array.from({ length: size }) : []) : [...asLines(news.songs, everySong), ...bandLines(news.bands)]);
  const mineToo = $derived(['home', 'song', 'band', 'tofind'].includes(page.kind) || own.includes(list) || !!list?.mood);
  const keep = $derived({ count: mineToo ? changes.length : 0, ...(SERVER ? { again: save } : { url: wall(changes.slice(0, 250)) }) });

  /* ---------- the records: what plays, and what is around it ---------- */
  const first = volumes[0];
  const heard = $derived(player.song || first.songs.find((s) => player.playable(s))); // before the first song, the player offers one
  const line = $derived(playable(player.song ? player.queue : first.songs));
  let crate = $state(), centre = $state(0), touched = 0;
  const front = $derived(line[centre] || heard);
  // The records follow the music. If you are looking at another one, they wait until the next song.
  const looking = () => Date.now() - touched < 20000;
  $effect(() => { if (!records || !crate) return; const some = line; untrack(() => { touched = 0; crate.reset(Math.max(0, some.indexOf(heard))); }); });
  $effect(() => { const i = line.indexOf(heard); if (records && crate && i >= 0) untrack(() => { if (!looking()) crate.go(i); }); });
  const settled = (i) => { touched = line[i] === player.song ? 0 : Date.now(); };
  const look = (i) => { i = Math.max(0, Math.min(line.length - 1, i)); settled(i); crate.go(i); };
  const tapped = (i) => { touched = 0; if (player.song) play(line[i], player.queue, player.list); else play(line[i], first.songs, first); crate.go(i); };
  function keys(e) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.target.id !== 'crate' || (!by && e.key !== 'Enter')) return;
    e.preventDefault();
    if (by) look(centre + by); else tapped(centre);
  }
  // The video: on its record, on the page of its song, or in the player.
  let screenSeen = $state(false);
  const place = $derived(phone.on && records ? 'full' : records && front === player.song ? 'row' : page.kind === 'song' && page.song === player.song && screenSeen ? 'page' : 'bar');

  /* ---------- playing: only a click plays or changes the song ---------- */
  function play(s, songs, p) {
    view.choose();
    if (s === player.song) { player.toggle(); return; }
    player.setQueue(songs, p);
    if (player.play(s) && player.where === 'bandcamp') location.hash = songLink(s); // its own play button is there
  }
  // A song on its own: what follows comes from a playlist it is in.
  function playSong(s) {
    if (s === player.song) { player.toggle(); return; }
    const p = homesOf(s)[0] || null;
    play(s, p ? p.songs : all, p);
  }
  const playHeard = () => { if (player.kept) view.choose(); if (player.song) player.toggle(); else play(heard, first.songs, first); };
  function playList(p) {
    const songs = p ? p.songs : all;
    if (player.song && player.list === p && songs.includes(player.song)) { player.toggle(); return; }
    if (p?.mood) { playMood(p); return; }
    const some = songs.filter((s) => player.flows(s)), s = player.shuffle ? weighted(some) : some[0];
    if (s || playable(songs)[0]) play(s || playable(songs)[0], songs, p);
  }
  // Similar, from the page of a song or a band: it plays, and what follows sounds like it.
  function similarTo(s, songs, p) {
    if (player.similar && player.song === s) { flip('similar'); return; }
    if (player.song !== s) play(s, songs, p);
    if (player.similar) dig(); else flip('similar');
  }
  const songOf = (band) => (band.songs.includes(player.song) ? player.song : band.songs.find((s) => player.flows(s)) || band.songs[0]);

  // There is always something next. Past the end a compilation leads to the next one, and any other list starts again.
  // Before the start it is the same the other way round.
  function beyond(by, from, songs, last) {
    const edge = (list) => { const some = list.filter((x) => player.flows(x)); return by > 0 ? some[0] : some.at(-1); };
    if (volumes.includes(from)) {
      for (let k = 1; k <= volumes.length; k++) {
        const p = volumes[(volumes.indexOf(from) + by * k + volumes.length * k) % volumes.length], s = edge(p.songs);
        if (s) return [p, s];
      }
    }
    const s = edge(songs);
    if (s && s !== last) return [from, s];
    // One song alone: go on in the compilation it comes from.
    const source = volumes.find((p) => p.songs.includes(last));
    if (!source) return [from, s];
    const i = source.songs.indexOf(last), near = edge(by > 0 ? source.songs.slice(i + 1) : source.songs.slice(0, i));
    return near ? [source, near] : beyond(by, source, source.songs, last);
  }
  function playBeyond(by) {
    // The end of the chain: a new one from there, without the songs you just heard.
    if (player.list?.like && by > 0) { const heard = player.queue; dig(heard); if (player.queue !== heard && player.turn(1)) return; }
    const from = player.list, [p, s] = beyond(by, from, player.queue, player.song);
    if (!s) { player.clear(); return; }
    if (p === from) { player.play(s); return; }
    player.setQueue(p.songs, p); player.play(s);
  }
  player.onend = () => playBeyond(1);
  function turn(by) {
    view.choose();
    if (!player.song) { const [s, p] = player.shuffle === 'all' ? anySong() : player.shuffle ? [fresh(first.songs), first] : [first.songs.filter((x) => player.flows(x))[by > 0 ? 1 : 0], first]; if (s) play(s, p.songs, p); return; }
    if (by < 0 && past.at(-1)?.to === player.song) { const x = past.pop(); hop(x.song, x.queue, x.list); } else if (!player.turn(by)) playBeyond(by);
  }
  mediaKeys(player, turn);
  // Your grades weigh in, unless random ignores them.
  function weighted(songs) {
    const odds = songs.map((s) => oddsOf(s, player.dice));
    let left = Math.random() * odds.reduce((a, b) => a + b, 0);
    return songs[odds.findIndex((o) => (left -= o) < 0)] || songs.at(-1);
  }
  // Not the ones you just heard. A short list has a short memory, or the low grades would have to fill in.
  function fresh(songs) {
    const pool = songs.filter((s) => player.flows(s)), late = new Set(past.slice(-Math.min(60, Math.ceil(pool.length * 0.12))).map((x) => x.song));
    return weighted(pool.filter((s) => s !== player.song && !late.has(s)));
  }
  // Any song from any playlist. It stays in the list that plays when the song is in there too.
  function anySong(here = player.list) {
    const everywhere = [...volumes, ...mine], s = fresh([...new Set(everywhere.flatMap((p) => p.songs))]);
    if (!s) return [];
    const homes = everywhere.filter((p) => p.songs.includes(s));
    return [s, homes.includes(here) ? here : homes[Math.floor(Math.random() * homes.length)]];
  }
  // A song of the list that plays. Every song comes once, then a new round starts.
  let round = { list: undefined, heard: new Set() };
  function listSong() {
    if (round.list !== player.list) round = { list: player.list, heard: new Set() };
    round.heard.add(player.song);
    const pool = player.queue.filter((s) => s !== player.song && player.flows(s));
    let left = pool.filter((s) => !round.heard.has(s));
    if (!left.length) { round.heard.clear(); left = pool; }
    return left.length ? weighted(left) : null;
  }
  // The play button of a mood: a song that fits, and the next ones come from that mood too.
  function playMood(p) {
    view.choose();
    const s = fresh(p.songs);
    if (!s) return;
    if (player.shuffle !== 'list') random('list');
    if (player.song) past.push({ song: player.song, queue: player.queue, list: player.list, to: s });
    hop(s, p.songs, p);
  }
  function hop(s, songs, p, from) { player.setQueue(songs, p); player.play(s, from); }
  const past = []; // where random came from, so previous leads back
  player.onshuffle = () => {
    const [s, songs, p] = player.shuffle === 'list' ? [listSong(), player.queue, player.list] : (([s, p]) => [s, p?.songs, p])(anySong());
    if (!s) return false;
    past.push({ song: player.song, queue: player.queue, list: player.list, to: s });
    hop(s, songs, p);
    return true;
  };
  // YOLO: a random second of a random compilation. The page stays where it is.
  function yolo() {
    view.choose();
    const alive = (v) => !player.dead.has(v);
    const pool = volumes.filter((p) => p !== player.list && p.videos.some((x) => alive(x.v)));
    while (pool.length) {
      const [p] = pool.splice(Math.floor(Math.random() * pool.length), 1);
      const cuts = p.songs.flatMap((s) => s.videos.filter((x) => alive(x.v) && x.e && p.videos.some((y) => y.v === x.v)).map((x) => ({ s, t: x.t, e: x.e })));
      if (!cuts.length) continue;
      // Not the first or the last 5%.
      const first = Math.min(...cuts.map((x) => x.t)), long = Math.max(...cuts.map((x) => x.e)) - first;
      const second = first + long * (0.05 + Math.random() * 0.9);
      const cut = cuts.find((x) => second >= x.t && second < x.e);
      if (!cut || (renegade(cut.s) && Math.random() > RARE)) { pool.push(p); continue; } // a hole between two songs, or a renegade: roll again
      // At least 40 seconds of the song are left.
      const { s, t, e } = cut, from = Math.floor(Math.max(0, Math.min(second, e - 40) - t));
      if (player.song) past.push({ song: player.song, queue: player.queue, list: player.list, to: s });
      player.setQueue(p.songs, p); player.play(s, from);
      return;
    }
  }
  // Thumbs down: off to Renegade Shoegaze, and on to what is next. A second press forgives. It can be undone for a few seconds.
  let sent = $state.raw(null), sentUntil;
  function nope(s = heard) {
    if (!need('nope', () => { if (!renegade(s)) nope(s); })) return;
    view.choose();
    if (renegade(s)) { forgive(s); player.say('removed from Renegade Shoegaze'); return; }
    const x = { song: s, marks: marksOf(s), on: player.song === s && { queue: player.queue, list: player.list, time: player.time } };
    sendAway(s);
    // Chains that were made before could still have it.
    for (const [id, p] of holes) if (p !== player.list && p !== list) holes.delete(id);
    if (x.on) turn(1);
    tell({ ...x, said: 'moved to Renegade Shoegaze' }, 7);
  }
  function tell(x, seconds) { sent = x; clearTimeout(sentUntil); sentUntil = setTimeout(() => { sent = null; }, seconds * 1000); }
  // Not shoegaze: gone from every list at once. Only for the admin, and it is saved in the database like a star.
  function notShoegaze(s) {
    const x = { song: s, marks: marksOf(s), said: 'removed', on: player.song === s && { queue: player.queue, list: player.list, time: player.time } };
    takeOut(s);
    for (const [id, p] of holes) if (p !== player.list && p !== list) holes.delete(id);
    if (x.on) { view.choose(); turn(1); } else if (page.song === s) location.replace('#' + (homesOf(s)[0]?.n ?? ''));
    for (let i = past.length; i--;) if (past[i].song === s) past.splice(i, 1);
    tell(x, 10);
  }
  function undo() {
    if (sent.back) { sent.back(); sent = null; return; }
    view.choose();
    const { song: s, marks, on } = sent;
    sent = null; putBack(s, marks);
    if (on) { if (past.at(-1)?.song === s) past.pop(); hop(s, on.queue, on.list, on.time); }
  }

  /* ---------- follow the rabbit ----------
     Play similar is a switch, like random. It plays nothing by itself: the song goes on, and what follows sounds like it.
     The chain is a list like any other. A click on a song elsewhere starts a new one. */
  const holes = new Map();
  function burrow(from, before = []) {
    if (!from) return undefined;
    if (!before.length && holes.has(from.id)) return holes.get(from.id);
    const songs = follow(from, all, volumes, (s) => player.flows(s) && !renegade(s) && !(gradeOf(s) && gradeOf(s) < 4), before);
    if (!songs) return undefined;
    const p = { n: 'like/' + from.id, name: `Like ${from.title}`, like: from, videos: [], songs, came: null };
    holes.set(from.id, p);
    return p;
  }
  let rejoining = false; // the last visit was in a chain, and its sounds are on their way
  function dig(before) {
    if (rejoining || !player.similar || !player.song || (player.list?.like && !before)) return;
    if (!rabbit.ready) { if (!rabbit.failed) wake().then(() => { if (rabbit.ready) dig(); else player.say('similar songs did not load. try again'); }); return; }
    const came = player.list?.like ? player.list.came : player.list, p = burrow(player.song, before);
    if (!p) { player.say('no sound data for this song. similar starts with the next one'); return; }
    p.came = came;
    player.setQueue(p.songs, p);
  }
  // Out again: the song goes on, in the list where it began if it is in there, or in a playlist it is in.
  function climbOut() {
    const s = player.song, came = player.list?.came;
    if (!s || !player.list?.like) return;
    const p = came?.songs.includes(s) ? came : homesOf(s)[0] || null;
    player.setQueue(p ? p.songs : all, p);
  }
  $effect(() => { if (player.song) untrack(() => dig()); });

  /* ---------- links ---------- */
  const sitesOf = (s) => {
    const title = s.title === 'title unknown' ? '' : s.title, q = encodeURIComponent(`${s.name} ${title}`), x = s.videos.find((y) => !y.on);
    const site = (name, look) => [s.links[name], s.artistLinks[name]].find((u) => /^https:/.test(u || '')) || look + q;
    return [['youtube', x ? `https://www.youtube.com/watch?v=${x.v}&t=${x.t}s` : 'https://www.youtube.com/results?search_query=' + q],
      ['spotify', s.links.spotify || 'https://open.spotify.com/search/' + encodeURIComponent(`${title} artist:"${s.name}"`.trim())],
      ['bandcamp', site('bandcamp', 'https://bandcamp.com/search?q=')], ['soundcloud', site('soundcloud', 'https://soundcloud.com/search?q=')]];
  };
  const google = (s) => 'https://www.google.com/search?q=' + encodeURIComponent(['shoegaze song', s.title === 'title unknown' ? '' : `"${s.title}"`, `by band "${s.name}"`, s.album, s.year].filter(Boolean).join(' '));

  /* ---------- the last visit ---------- */
  // Every second, so a refresh costs nothing.
  const second = $derived(Math.floor(player.time));
  $effect(() => {
    if (player.song && !player.kept) store.set('last', JSON.stringify({ id: player.song.id, list: player.list ? player.list.n : 'all', time: second, length: Math.round(player.length) }));
  });
  function remember() {
    let last;
    try { last = JSON.parse(store.get('last')); } catch { /* nothing to remember */ }
    const s = last && byId.get(last.id);
    if (!s) return;
    const chain = !!last.list?.startsWith('like/');
    const p = last.list === 'all' ? null : [!chain && find(last.list), ...volumes, ...mine].find((x) => x && x.songs.includes(s)) || null;
    rejoining = chain;
    player.setQueue(p ? p.songs : all, p);
    // The last seconds of a song are not worth coming back to.
    if (!player.keep(s, last.length && last.time > last.length - 5 ? 0 : last.time || 0, last.length || 0)) { rejoining = false; return; }
    // The sounds take a moment. Then the song is back in its chain, or starts a new one.
    if (chain) wake().then(() => {
      rejoining = false;
      const q = player.song === s && rabbit.ready && find(last.list);
      if (q && q.songs.includes(s)) player.setQueue(q.songs, q); else dig();
    });
  }
  onMount(() => {
    remember();
    const hands = ['pointerdown', 'keydown', 'wheel', 'touchmove'], touch = (e) => { if (touched && e.target.closest?.('#stage')) touched = Date.now(); };
    for (const h of hands) addEventListener(h, touch, { passive: true });
    return () => { for (const h of hands) removeEventListener(h, touch); };
  });
  let sheet = $state(), addLink = $state();
  const openRate = (s, more) => { if (phone.on) sheet.open('song', s); else if (need('grade', () => rate.open(s, more))) rate.open(s, more); };

  /* ---------- on a phone (src/phone) ----------
     Random is on or off there: a playlist in any order. "Any song" is something you play, like a playlist. */
  let editing = $state(false), into = $state.raw(null);
  $effect(() => { void page.at; untrack(() => { editing = false; if (page.kind !== 'search') into = null; }); });
  $effect(() => { void phone.on; untrack(() => { if (view) view.open(); }); });
  function playAny() {
    if (player.going && player.shuffle === 'all') { player.toggle(); return; }
    view.choose();
    const [s, p] = anySong();
    if (!s) return;
    if (player.song) past.push({ song: player.song, queue: player.queue, list: player.list, to: s });
    random('all'); hop(s, p.songs, p);
  }
  // Leaving "any song" for a playlist or a song: it plays in order again.
  const orderly = () => { if (phone.on && player.shuffle === 'all') random(''); };
  const tapList = (p) => { const was = player.shuffle === 'all' && player.going && player.list === p; orderly(); if (!was) playList(p); };
  const tapSong = (s, songs, p) => { if (s !== player.song) orderly(); if (songs) play(s, songs, p); else playSong(s); };
  // The random button of a playlist plays it, in any order. While it plays, it is a switch.
  function mixList(p) {
    const songs = p ? p.songs : all;
    if (player.song && player.list === p && songs.includes(player.song) && player.shuffle !== 'all') { random(player.shuffle ? '' : 'list'); player.say(player.shuffle ? 'random is on' : 'random is off'); if (!player.going) playHeard(); return; }
    random('list');
    const s = fresh(songs) || playable(songs)[0];
    if (s) play(s, songs, p);
  }
  const flipRandom = () => { random(player.shuffle ? '' : 'list'); player.say(player.shuffle ? 'random is on' : 'random is off'); };
  // What you had on last, and the ones everybody wants.
  let recent = $state.raw((store.get('recent') || '').split(' ').filter(Boolean));
  $effect(() => {
    const p = player.list, any = player.shuffle === 'all';
    if (!p || any || player.kept || p.like || p.artist || p.mood) return;
    untrack(() => { recent = [p.n, ...recent.filter((n) => n !== p.n)].slice(0, 8); store.set('recent', recent.join(' ')); });
  });
  const quick = $derived([...new Set([favorites, me.who === 'member' ? editorial : best, ...recent.map(find), ...[...volumes].reverse().slice(0, 2), ...mine.slice(0, 4)])].filter((p) => p && !p.gone && p.songs.length).slice(0, 6));
  const newList = () => { if (!wantList(newList)) return; const p = makeList('New playlist'); location.hash = p.n; setTimeout(() => { editing = true; }, 60); };
  function dropList(p) { throwAway(p); editing = false; tell({ text: `${p.name} deleted`, back: () => { bringBack(p); location.hash = p.n; } }, 8); location.replace('#library'); }
  const addTo = (p) => { into = p; editing = false; location.hash = 'search'; };
  // A change to the playlist that plays counts for what comes next.
  $effect(() => { const p = player.list; if (p?.here) { const songs = p.songs; untrack(() => { if (songs.includes(player.song) || !player.song) player.queue = songs; }); } });
  let went = 0;
  const back = () => { if (went > 0) history.back(); else location.hash = ''; };
  const who = () => { if (account.token) sheet.open('me'); else ask(); };
  const iconOf = (p) => p.icon || (p.mood ? 'mood' : '');
  // Songs that sound like the one that plays, or that played last.
  const likeLast = () => { if (!player.song) { playAny(); return; } if (!player.similar) flip('similar'); if (!player.going) playHeard(); location.hash = 'records'; };
  const tabOf = $derived({ home: '', search: 'search', art: 'art' }[page.kind] ?? 'library');
  // A swipe over the names flips the records too, because the video covers them on a phone.
  let down = null;
  const swipe = {
    ontouchstart: (e) => { down = e.touches[0]; },
    ontouchend: (e) => { const t = e.changedTouches[0], x = t.clientX - down?.clientX, y = t.clientY - down?.clientY; if (Math.abs(x) > 45 && Math.abs(x) > 2 * Math.abs(y)) look(centre + (x < 0 ? 1 : -1)); },
  };
</script>

<svelte:window onkeydown={keys} onhashchange={() => { went++; }} />

<div id="sky" class={[page.kind, { art, phone: phone.on }]} data-mood={list?.mood}>
  <Sky mood={list?.mood ?? (phone.on && player.song && !player.kept && ['home', 'records'].includes(page.kind) ? player.list?.mood : undefined)} />
  {#if phone.on}
    {#if ['song', 'account', 'tofind', 'wait'].includes(page.kind)}<header><button class="i" aria-label="Back" onclick={back}><Icon name="back" /></button><h1><a href="#">shoegaze</a></h1><span></span></header>{/if}
  {:else}<header>
    <button id="menu-open" aria-label="Menu" aria-haspopup="dialog" onclick={() => menu.open()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 8h18M3 16h12" /></svg></button>
    <h1><a href="#">shoegaze</a></h1>
    <Colors say={(what) => player.say(what)} />
    {#if art || records}<button id="leave" aria-label="Close" title="close" onclick={() => view.leave()}><Icon name="close" /></button>
    {:else}<button id="search-open" aria-label="Search" title="search" aria-haspopup="dialog" onclick={() => search.open()}><Icon name="find" /></button>{/if}
  </header>{/if}
  <!-- Always here, because the video lives in it. Only the records page shows the records. -->
  <div id="stage" class={{ away: !records || phone.on }}><Crate bind:this={crate} songs={records && !phone.on ? line : []} {player} {place} bind:centre {settled} {tapped} /></div>
  <View bind:this={view} bind:page {read} {player}>
    {#snippet library({ at })}<PLibrary tab={at} lists={[...own, ...moods, ...mine]} icon={iconOf} {every} {volumes} {player} playList={tapList} make={newList} count={every.reduce((n, a) => n + a.songs.length, 0)} tofind={unfound.songs.length} />{/snippet}
    {#snippet search()}<PSearch {all} lists={[...own, ...moods, ...mine, ...volumes]} {artists} {every} {player} pick={tapSong} playList={tapList} {playAny} rate={openRate} {into} done={back} similar={likeLast} icon={iconOf} />{/snippet}
    {#snippet home()}{#if phone.on}<PHome {player} count={playable(all).length} {quick} icon={iconOf} {moods} mine={me.who === 'admin' ? mine.filter((p) => !p.mix) : ownLists()} site={me.who === 'admin' ? mine.filter((p) => p.mix) : siteLists()} {volumes} {artists} {every} {playAny} playList={tapList} {yolo} {who} {keep} />{:else}<Home song={player.song} {player} {own} {moods} {mine} {volumes} tofind={unfound} {artists} {every} play={playHeard} {playList} {playMood} {yolo} {nextRandom} {keep} />{/if}{/snippet}
    {#snippet bands()}<Bands bands={every} {player} {playList} {keep} />{/snippet}
    {#snippet list({ list }, aim)}{#if phone.on}<PList {list} songs={playable(list ? list.songs : all)} {player} play={() => tapList(list)} playSong={(s) => tapSong(s, list ? list.songs : all, list)} random={() => mixList(list)} rate={openRate} {aim} empty={list?.empty || ''} {back} add={() => addTo(list)} remove={() => dropList(list)} bind:editing />{:else}<List {list} songs={playable(list ? list.songs : all)} {player} play={() => playList(list)} playSong={(s) => play(s, list ? list.songs : all, list)} {nextRandom} rate={openRate} {keep} {aim} empty={list?.empty || ''} />{/if}{/snippet}
    {#snippet song({ song })}<Song {song} {player} {all} homes={homesOf(song)} sites={sitesOf(song)} google={google(song)} play={() => playSong(song)} {playSong} similar={() => { const p = homesOf(song)[0] || null; similarTo(song, p ? p.songs : all, p); }} nope={() => nope(song)} remove={admin || !SERVER ? () => notShoegaze(song) : null} rate={openRate} {keep} bind:seen={screenSeen} />{/snippet}
    {#snippet band({ list: band })}
      {@const left = playable(band.songs)}{@const shown = left.length && left.length < band.songs.length ? { ...band, songs: left } : band}
      {#if phone.on}
        <PList list={shown} songs={shown.songs} {player} play={() => { orderly(); play(songOf(band), band.songs, band); }} playSong={(s) => tapSong(s, band.songs, band)} random={() => mixList(band)} rate={openRate} {back} similar={() => similarTo(songOf(band), band.songs, band)} isSimilar={player.similar && band.songs.includes(player.song)}
          about={[aboutBand(band.songs[0].by), `${shown.songs.length} ${shown.songs.length === 1 ? 'song' : 'songs'}`].filter(Boolean).join('. ')} sites={homesOfBand(band)} openIt={admin || !SERVER ? () => addLink.open(band) : null}>
          {#snippet more()}<Works part="around" band={shown} {artists} {all} {player} pick={(s) => play(s, band.songs, band)} {playList} rate={openRate} {homesOf} />{/snippet}
        </PList>
      {:else}
      <Band addLink={() => addLink.open(band)} band={shown} playing={player.going && band.songs.includes(player.song)} similar={player.similar && band.songs.includes(player.song)} play={() => play(songOf(band), band.songs, band)} rabbit={() => similarTo(songOf(band), band.songs, band)} {keep} />
      <Works band={shown} {artists} {all} {player} pick={(s) => play(s, band.songs, band)} {playList} rate={openRate} {homesOf} />
      {/if}
    {/snippet}
    {#snippet tofind()}<Top name="Songs to find" {keep}>{#snippet sub()}{missing.length} songs{/snippet}</Top><Missing songs={missing} {admin} />{/snippet}
    {#snippet account()}<Account />{/snippet}
    {#snippet wait()}<Top name="loading" />{/snippet}
    {#snippet art()}<Art close={() => view.leave()} />{/snippet}
    {#snippet records()}{#if phone.on}<PFull song={heard} {player} play={playHeard} {turn} random={flipRandom} {flip} nope={() => nope()} sheet={(kind, s) => sheet.open(kind, s)} close={() => (went > 0 ? history.back() : view.leave())} />{:else}
      <div id="front" class={{ other: front !== heard }} {...swipe}><a class="t" href={songLink(front)}>{front.title}</a><a class="b" href={bandLink(front)}>{front.name}</a>
        <p>{#if player.song}from {#if player.list}<a href="#{player.list.n}">{player.list.name}</a>{:else}<a href="#all">all songs</a>{/if}{:else}<a href="#{first.n}">{first.name}</a>{/if}</p></div>
    {/if}{/snippet}
  </View>
  {#if phone.on}
    {#if !records}<PFoot song={heard} {player} play={playHeard} {turn} at={tabOf} open={() => { location.hash = 'records'; }} />{/if}
    {#if sent}<p id="note" class="sent" role="status">{sent.text || `${sent.song.title} ${sent.said}`}<button onclick={undo}>undo</button></p>{:else if player.note}<p id="note" role="status">{player.note}</p>{/if}
  {:else}<Bar open={records} big={records && front === heard} grow={() => { if (records) { touched = 0; crate.go(line.indexOf(heard)); } else location.hash = 'records'; }} started={!!player.song && !player.kept} song={heard} {player} {turn} play={playHeard} {flip} {nextRandom} rate={openRate} {yolo} nope={() => nope()} {sent} {undo} leave={() => view.leave()} />{/if}
</div>

<Menu bind:this={menu} {own} {moods} at={page.at} {player} {flip} {playMood} {yolo} keep={() => ({ ...keep, count: changes.length })} />
<Search bind:this={search} {all} lists={[...own, ...moods, ...mine, ...volumes]} {artists} {player} pick={playSong} rate={openRate} />
<PSheet bind:this={sheet} {player} similar={(s) => { const p = homesOf(s)[0] || null; if (player.similar && player.song === s) return; similarTo(s, p ? p.songs : all, p); }} {nope} remove={admin || !SERVER ? notShoegaze : null} playNext={(s) => play(s, player.queue, player.list)} />
<Join say={(what) => player.say(what)} />
<AddLink bind:this={addLink} />
<Rate bind:this={rate} {player} {flip} remove={admin || !SERVER ? notShoegaze : null} />
