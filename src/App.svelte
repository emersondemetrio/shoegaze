<script>
  import { onMount, tick, untrack } from 'svelte';
  import Crate from './lib/Crate.svelte';
  import Icon from './lib/Icon.svelte';
  import Bar from './lib/Bar.svelte';
  import Menu from './lib/Menu.svelte';
  import SongRow from './lib/SongRow.svelte';
  import Shelf from './lib/Shelf.svelte';
  import Rate from './lib/Rate.svelte';
  import Mood from './lib/Mood.svelte';
  import Search from './lib/Search.svelte';
  import Missing from './lib/Missing.svelte';
  import { Player } from './lib/player.svelte.js';
  import { SAME, tiny } from './lib/catalog.js';
  import Band from './lib/Band.svelte';
  import Works from './lib/Works.svelte';
  import Follows from './lib/Follows.svelte';
  import { unsavedPages, wakeBands } from './lib/bands.svelte.js';
  import { mediaKeys } from './lib/keys.svelte.js';
  import { MOODS, RARE, moodsOf, oddsOf, loved, gradeOf, unsaved, renegade, sendAway, forgive, marksOf, putBack } from './lib/marks.svelte.js';
  import { store } from './lib/store.js';
  import { follow, rabbit, wake } from './lib/rabbit.svelte.js';
  import Sky from './lib/Sky.svelte';
  import Art from './lib/Art.svelte';

  let { catalog } = $props();
  // svelte-ignore state_referenced_locally
  const { all, missing, byId, artists, volumes, mine, blocked } = catalog;
  const player = new Player(blocked);

  player.autoplay = store.get('autoplay') !== 'off';
  player.repeat = store.get('repeat') === 'on';
  player.shuffle = store.get('shuffle') === 'on';
  player.dice = store.get('dice') === 'on';
  player.similar = store.get('similar') === 'on' && !player.shuffle;
  const flip = (what) => {
    player[what] = !player[what]; store.set(what, player[what] ? 'on' : 'off');
    // Random and the rabbit both choose the next song, so only one of them can be on.
    if (what === 'shuffle' && player.shuffle && player.similar) { flip('similar'); return; }
    if (what !== 'similar') return;
    if (player.similar) { if (player.shuffle) flip('shuffle'); dig(); } else climbOut();
  };

  /* ---------- lists ---------- */
  const favorites = { n: 'favorites', name: 'Favorites', videos: [], empty: 'tap the star on a song and it lands here',
    get songs() { return all.filter(loved).sort((a, b) => loved(b).localeCompare(loved(a))); } };
  const best = { n: 'best', name: 'Best songs', videos: [], empty: 'grade a song and it lands here',
    get songs() { return all.filter(gradeOf).sort((a, b) => gradeOf(b) - gradeOf(a) || !!loved(b) - !!loved(a) || a.key.localeCompare(b.key, 'en')); } };
  const renegades = { n: 'renegade', name: 'Renegade Shoegaze', videos: [], empty: 'press thumbs down on a song and it lands here',
    get songs() { return all.filter(renegade).sort((a, b) => renegade(b).localeCompare(renegade(a))); } };
  const own = [favorites, best, renegades];
  // The songs you add yourself come first.
  const moods = MOODS.map((m) => ({ n: m, name: m[0].toUpperCase() + m.slice(1), mood: m, videos: [], empty: 'tap the face in the player while a song plays and it lands here',
    get songs() { return all.filter((s) => moodsOf(s).includes(m)).sort((a, b) => a.turn - b.turn); } }));
  const tofind = { n: 'to-find', name: 'Songs to find', videos: [], songs: missing };
  const moved = {};
  const find = (n) => (n?.startsWith('like/') ? burrow(byId.get(n.slice(5))) : n?.startsWith('a/') ? bands.get(n) : n?.startsWith('artist/') ? artists.get(n.slice(7)) || moved[n] : [...own, ...moods, tofind, ...mine, ...volumes].find((p) => p.n === n || p.was === n));
  const bands = new Map([...artists.values()].map((a) => [a.n, a]));
  // Links to a band that turned out to be the same as another one.
  for (const [old, key] of Object.entries(SAME)) if (artists.has(key)) { bands.set('a/' + tiny(old), artists.get(key)); artists.has(old) || (moved['artist/' + old] = artists.get(key)); }
  const home = volumes[0];
  function leaveArt() { if (player.song && following) { wanted = player.song; visit(player.list); } else visit(list); }
  function goHome() { wanted = home.songs[0]; visit(home); }

  /* ---------- what is open ---------- */
  let art = $state(false);          // the picture page covers the records, and the music goes on
  const place = (p) => { if (!art) history.replaceState(null, '', '#' + (p ? p.n : 'all')); };
  let list = $state.raw(null);      // null is A to Z
  let records = $state.raw([]);     // its songs, in the order they had when it was opened
  let centre = $state(0);
  let letter = $state('A');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  // The player floats at the bottom while its record is not in front of you.
  let crateSeen = $state(true);
  // A band has a page of its own. Like the photo page, it stays where it is while the music goes on.
  const band = $derived(!art && list?.artist ? list : null);
  $effect(() => { if (band) { wakeBands(); wake(); } });
  const floating = $derived(!!player.song && (art || band || !isPlaying || !crateSeen));
  const watch = (node) => { const o = new IntersectionObserver((e) => { crateSeen = e.at(-1).intersectionRatio > 0.35; }, { threshold: [0, 0.35, 0.7] }); o.observe(node); return () => o.disconnect(); };
  let bandList, menu, crate, shelf, rate, feel, search, wanted = null, index = $state();

  const song = $derived(records[centre] || null);
  const isPlaying = $derived(player.song && song === player.song);
  const live = $derived(isPlaying && player.going);
  const shown = $derived(list ? records : all.filter((s) => s.letter === letter));
  const changes = $derived(list?.artist ? unsavedPages() : own.includes(list) || list?.mood || list === tofind ? [...unsaved(everySong), ...unsavedPages()] : []);
  // A link holds about 250 changes. The rest shows up again after the first ones are saved.
  const keepLink = (some) => `https://github.com/emersondemetrio/shoegaze/issues/new?title=wall&body=${encodeURIComponent(some.slice(0, 250).join('\n'))}`;
  const everySong = new Map([...byId, ...missing.map((s) => [s.id, s])]);
  const other = (l) => (l === '#' ? 'Other letters' : l);

  function open(next, start) {
    list = next;
    records = list === tofind ? [] : (list ? list.songs : all).filter((s) => player.playable(s));
    const playing = player.song;
    if (!list?.artist && !list?.like) { store.set('mode', list ? list.n : 'all'); if (list) store.set('list', list.n); }
    // A song that was asked for comes first, then the one that plays, then the last place in this list.
    const s = wanted || (records.includes(playing) ? playing : records[start] || records.find((x) => player.playable(x)) || records[0]);
    const i = Math.max(0, records.indexOf(s));
    wanted = null;
    centre = i; following = !playing || s === playing;
    if (!list && records[i]) letter = records[i].letter;
    crate.reset(i);
  }
  const visit = (p) => { scrollTo({ top: 0 }); const h = '#' + (p ? p.n : 'all'); if (location.hash === h) route(); else location.hash = h; };
  function route() {
    const asked = decodeURIComponent(location.hash.slice(1));
    art = asked === 'art';
    if (art && records.length) return;
    const h = (!art && asked) || store.get('mode') || '';
    if (h === 'all') { open(null); return; }
    // A link into a rabbit hole: the sounds have to be here first.
    if (h.startsWith('like/') && !rabbit.ready && !rabbit.failed) { if (!list) open(home); wake().then(() => { if (location.hash.slice(1) === h) route(); }); return; }
    const p = find(h) || home;
    if (asked && (p.was === asked || (p.artist && p.n !== asked))) place(p); // an old, long link
    open(p, own.includes(p) || p.artist || p.like ? undefined : Math.min(Number(store.get('at.' + p.n) ?? store.get('at.' + p.was)) || 0, p.songs.length - 1));
  }

  /* ---------- follow the rabbit ---------- */
  // Play similar is a switch, like random. It plays nothing by itself: the song goes on, and what follows sounds like it.
  // The chain is a list like any other, so the records show where it leads. A click on a song elsewhere starts a new one.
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
    if (!rabbit.ready) { if (!rabbit.failed) wake().then(() => { if (rabbit.ready) dig(); else player.say('the rabbit did not load. try again'); if (following) showPlaying(); }); return; }
    const came = player.list?.like ? player.list.came : player.list, p = burrow(player.song, before);
    if (!p) { player.say('nobody listened to this one yet, so the rabbit waits for the next song'); return; }
    p.came = came;
    player.setQueue(p.songs, p);
    if (following) showPlaying();
  }
  // Out again: the song goes on, in the list where it began if it is in there, or in the compilation it comes from.
  function climbOut() {
    const s = player.song, came = player.list?.came;
    if (!s || !player.list?.like) { if (list?.like && !s) visit(home); return; }
    const p = came?.songs.includes(s) ? came : volumes.find((x) => x.songs.includes(s)) || mine.find((x) => x.songs.includes(s)) || null;
    player.setQueue(p ? p.songs : all, p);
    if (following || list?.like) { following = true; if (!art) showPlaying(); }
  }

  /* ---------- the rule: only a click plays or changes the song. Scrolling just looks around ---------- */
  // While you stay on the song that plays, the records follow it to the next one. Look elsewhere and they stay put.
  let following = true;
  // The one place that puts the page on the song that plays. It never asks the scroll position: that can be on its way somewhere.
  function showPlaying() {
    const s = player.song;
    if (!s || art || band) return;
    following = true;
    if ((list === player.list || (!list && !player.list?.like)) && records.includes(s)) crate.go(records.indexOf(s)); else { wanted = s; place(player.list); open(player.list); }
  }
  // A new song: the page goes along. Only if you are busy looking around somewhere else, it waits until the next one.
  let touched = 0;
  const busyElsewhere = () => !following && Date.now() - touched < 20000;
  $effect(() => { if (player.song) untrack(() => { dig(); if (!busyElsewhere()) showPlaying(); }); });
  onMount(() => {
    const hands = ['pointerdown', 'keydown', 'wheel', 'touchmove'], touch = () => { touched = Date.now(); };
    for (const h of hands) addEventListener(h, touch, { passive: true });
    const seen = () => { if (!document.hidden && following) showPlaying(); };
    document.addEventListener('visibilitychange', seen);
    return () => { for (const h of hands) removeEventListener(h, touch); document.removeEventListener('visibilitychange', seen); };
  });
  $effect(() => { if (!list && song && song.letter !== letter) letter = song.letter; });
  $effect(() => { if (list && !list.like && song) store.set('at.' + list.n, centre); });
  // YouTube refused a song. It leaves the page, and the others close the gap.
  $effect(() => {
    if (!player.dead.size) return;
    untrack(() => {
      if (records.every((s) => player.playable(s))) return;
      const at = records[centre], left = records.filter((s) => player.playable(s));
      const i = left.includes(at) ? left.indexOf(at) : Math.min(centre, left.length - 1);
      records = left; centre = Math.max(0, i);
      if (list === player.list) player.queue = left;
      crate.reset(centre).then(() => { if (following) showPlaying(); });
    });
  });
  function settled(i) { touched = Date.now(); following = records[i] === player.song; }
  function look(i, jump) { i = Math.max(0, Math.min(records.length - 1, i)); following = records[i] === player.song; crate.go(i, jump); }
  function start(s) {
    if (s === player.song) player.toggle(); else { player.setQueue(records, list); player.play(s); }
    look(records.indexOf(s), Math.abs(records.indexOf(s) - centre) > 12);
  }
  // From the search: the song opens in the playlist it comes from, so more songs follow.
  function found(s) {
    if (records.includes(s)) { pick(s); return; }
    const from = [...volumes, ...mine].find((p) => p.songs.includes(s)) || null;
    player.setQueue(from ? from.songs : all, from); player.play(s); wanted = s; visit(from);
  }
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
  // Back to the song that plays, in the list it plays from.
  function back() { scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); if (band) { toPlaylist(player.song); return; } if (!art && records.includes(player.song)) look(records.indexOf(player.song)); else { wanted = player.song; visit(player.list); } }
  function openArtist(s) { wanted = s; visit(artists.get(s.by)); }
  // The playlists a song is in. From a band's page a song leads to its record in there, and the music goes on from it.
  const homesOf = (s) => [...volumes, ...mine].filter((p) => p.songs.includes(s));
  function toPlaylist(s, p) {
    p ??= player.list && !player.list.artist ? player.list : homesOf(s)[0] || null;
    if (s === player.song && p !== player.list) player.setQueue(p ? p.songs : all, p);
    wanted = s; visit(p);
  }
  const bandPlays = $derived(band && player.song && band.songs.includes(player.song) && player.going);
  function playBand() { if (player.song && band.songs.includes(player.song)) player.toggle(); else start(records.find((s) => player.flows(s)) || records[0]); }
  function rabbitFrom() {
    if (player.similar && player.song) { flip('similar'); return; }
    if (!player.song || !band.songs.includes(player.song)) start(records.find((s) => player.flows(s)) || records[0]);
    if (!player.similar) flip('similar'); else dig();
  }
  const tapped = (i) => start(records[i]);
  function pick(s) { if (s !== player.song || !player.going) start(s); else look(records.indexOf(s)); scrollTo({ top: 0, behavior: 'smooth' }); }
  // The bar is about the song that was started. Before the first one it is about the record in front.
  const heard = $derived(player.song || song);
  // Pressing next or previous always brings the page to the song.
  function turn(by) {
    if (player.song) following = true;
    if (!player.song) {
      if (by < 0 || !player.shuffle) { skip(by); return; }
      const [s, p] = anySong();
      if (!s) return;
      if (list) { wanted = s; visit(p); } else look(records.indexOf(s), true);
    } else if (by < 0 && past.at(-1)?.to === player.song) { const x = past.pop(); hop(x.song, x.queue, x.list); }
    else if (!player.turn(by)) playBeyond(by);
  }
  mediaKeys(player, turn);
  function skip(by) {
    if (records[centre + by]) { look(centre + by); return; }
    const [p, s] = beyond(by, list, records, song);
    if (p === list) look(records.indexOf(s), true); else if (s) { wanted = s; visit(p); }
  }
  // Random is a switch. It plays nothing by itself: it makes the next song any song from any playlist.
  // Your grades weigh in, unless true random is on.
  function weighted(songs) {
    const odds = songs.map((s) => oddsOf(s, player.dice));
    let left = Math.random() * odds.reduce((a, b) => a + b, 0);
    return songs[odds.findIndex((o) => (left -= o) < 0)] || songs.at(-1);
  }
  function anySong(here = player.song ? player.list : list) {
    // Inside a mood it stays in that mood.
    const everywhere = here?.mood ? [here] : [...volumes, ...mine], pool = [...new Set(everywhere.flatMap((p) => p.songs))].filter((s) => player.flows(s));
    // Not the ones you just heard. A short list has a short memory, or the low grades would have to fill in.
    const late = new Set(past.slice(-Math.min(60, Math.ceil(pool.length * 0.12))).map((x) => x.song));
    const some = pool.filter((s) => s !== song && s !== player.song && !late.has(s));
    const one = (x) => x[Math.floor(Math.random() * x.length)], s = weighted(some);
    if (!s) return [];
    return [s, one(everywhere.filter((p) => p.songs.includes(s)))];
  }
  // The play button of a mood: a song that fits, and random stays on so the next ones do too.
  function playMood(p) {
    const [s] = anySong(p);
    if (!s) return;
    if (!player.shuffle) flip('shuffle');
    if (player.song) past.push({ song: player.song, queue: player.queue, list: player.list, to: s });
    player.setQueue(p.songs, p); player.play(s);
    if (p === list && !art) look(records.indexOf(s), true); else { wanted = s; visit(p); }
  }
  // Plays a song from another list. The page follows by itself.
  function hop(s, songs, p, from) { player.setQueue(songs, p); player.play(s, from); }
  const past = []; // where random came from, so previous leads back
  player.onshuffle = () => {
    const [s, p] = anySong();
    if (!s) return false;
    const from = { song: player.song, queue: player.queue, list: player.list, to: s };
    past.push(from);
    if (!list && following) hop(s, all, null); else hop(s, p.songs, p);
    return true;
  };
  // YOLO: a random second of a random compilation. A click that plays, so the page goes there too.
  let dropped = $state.raw(null);
  function yolo() {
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
      player.setQueue(p.songs, p); player.play(s, from); dropped = s;
      if (!art) { if (p === list) look(records.indexOf(s), true); else { wanted = s; visit(p); } }
      return;
    }
  }
  // Thumbs down: off to Renegade Shoegaze, and on to what is next. A second press forgives. It can be undone for a few seconds.
  let sent = $state.raw(null), sentUntil;
  function nope() {
    const s = heard;
    if (renegade(s)) { forgive(s); player.say('forgiven'); return; }
    const x = { song: s, marks: marksOf(s), on: player.song === s && { queue: player.queue, list: player.list, time: player.time } };
    sendAway(s);
    // Chains that were made before could still have it.
    for (const [id, p] of holes) if (p !== player.list && p !== list) holes.delete(id);
    turn(1);
    sent = x; clearTimeout(sentUntil); sentUntil = setTimeout(() => { sent = null; }, 7000);
  }
  function undo() {
    const { song: s, marks, on } = sent;
    sent = null; putBack(s, marks);
    if (on) { if (past.at(-1)?.song === s) past.pop(); following = true; hop(s, on.queue, on.list, on.time); } else if (records.includes(s)) look(records.indexOf(s));
  }
  function keys(e) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.target.id !== 'crate' || (!by && e.key !== 'Enter')) return;
    e.preventDefault();
    if (by) look(centre + by); else if (song) start(song);
  }
  // The video covers the record on a phone, so a swipe over the song name flips the records too.
  let down = null;
  const swipe = {
    ontouchstart: (e) => { down = e.touches[0]; },
    ontouchend: (e) => { const t = e.changedTouches[0], x = t.clientX - down?.clientX, y = t.clientY - down?.clientY; if (Math.abs(x) > 45 && Math.abs(x) > 2 * Math.abs(y)) look(centre + (x < 0 ? 1 : -1)); },
  };

  /* ---------- the menu on a phone ---------- */
  // Opens the list of everything in there, once the page is on it.
  function browse(p) {
    if (!p === !list) { shelf.open(); return; }
    addEventListener('hashchange', () => shelf.open(), { once: true });
    visit(p);
  }

  /* ---------- links ---------- */
  const q = $derived(song ? encodeURIComponent(`${song.name} ${song.title}`) : '');
  const site = (name, search) => [song.links[name], song.artistLinks[name]].find((u) => /^https:/.test(u || '')) || search + q;
  const sites = $derived.by(() => {
    if (!song) return [];
    const x = (isPlaying && !player.video.on && player.video) || song.videos.find((y) => !y.on), title = song.title === 'title unknown' ? '' : song.title;
    return [['bandcamp', site('bandcamp', 'https://bandcamp.com/search?q=')], ['soundcloud', site('soundcloud', 'https://soundcloud.com/search?q=')],
      ['spotify', song.links.spotify || 'https://open.spotify.com/search/' + encodeURIComponent(`${title} artist:"${song.name}"`.trim())],
      ['youtube', x ? `https://www.youtube.com/watch?v=${x.v}&t=${x.t}s` : 'https://www.youtube.com/results?search_query=' + q]];
  });
  const google = $derived(song && 'https://www.google.com/search?q=' + encodeURIComponent(['shoegaze song', song.title === 'title unknown' ? '' : `"${song.title}"`, `by band "${song.name}"`, song.album, song.year].filter(Boolean).join(' ')));
  const label = (n) => `${n.toLocaleString('en')} ${n === 1 ? 'song' : 'songs'}`;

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
    // The page stays where the link says, unless the link says nothing. It goes to the song if that is in this list.
    const here = () => { if (!art && records.includes(s) && list === player.list) { wanted = s; open(list); } };
    touched = Date.now(); following = !art && !location.hash; rejoining = chain;
    player.setQueue(p ? p.songs : all, p);
    // The last seconds of a song are not worth coming back to.
    if (!player.keep(s, last.length && last.time > last.length - 5 ? 0 : last.time || 0, last.length || 0)) { rejoining = false; return; }
    here();
    // The sounds take a moment. Then the song is back in its chain, or starts a new one.
    if (chain) wake().then(() => {
      rejoining = false;
      const q = player.song === s && rabbit.ready && find(last.list);
      if (q && q.songs.includes(s)) { player.setQueue(q.songs, q); here(); if (following) showPlaying(); } else dig();
    });
  }
  onMount(() => { route(); remember(); });
</script>

<svelte:window onhashchange={() => { route(); scrollTo({ top: 0 }); }} onkeydown={keys} />

<div id="sky" class={{ lists: list, art, band }} data-mood={list?.mood}>
  <Sky mood={list?.mood} />
  <header>
    <button id="menu-open" aria-label="Menu" aria-haspopup="dialog" onclick={() => menu.open()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 8h18M3 16h12" /></svg></button>
    <h1><a href="#{home.n}" onclick={(e) => { e.preventDefault(); goHome(); }}>shoegaze</a></h1>
    <div id="tools">
      {#if band}<button id="shelf-too" aria-label="Playlists" title="playlists" aria-haspopup="dialog" onclick={() => shelf.open()}><Icon name="list" /></button>{/if}
      <button id="search-open" aria-label="Search" title="search" aria-haspopup="dialog" onclick={() => search.open()}><Icon name="find" /></button>
      <button id="art-leave" aria-label="Back to the music" onclick={leaveArt}><Icon name="close" /></button>
    </div>
  </header>
  <div id="where">
    <button id="shelf-open" aria-haspopup="dialog" onclick={() => shelf.open()}><b id="list-name">{list ? list.name : 'All songs'}</b><Icon name="down" /></button>{#if list?.mood && records.length}<button id="mood-play" aria-label="Play {list.mood} songs" title="play something {list.mood}" onclick={() => playMood(list)}><Icon name="go" />play</button>{/if}
    <span id="list-size" class={{ some: records.length }}>{list === tofind ? `${label(missing.length)} that cannot play yet` : list?.like ? 'each song sounds like the one before' : records.length ? label(records.length) : list?.empty || ''}</span>
    {#if changes.length}
      <a id="keep" target="_blank" rel="noopener" href={keepLink(changes)}>{changes.length} {changes.length === 1 ? 'change' : 'changes'} only in this browser. keep on github</a>
    {/if}
  </div>
  <div id="stage" class={{ none: list === tofind }} {@attach watch}><Crate bind:this={crate} songs={records} {player} {floating} bind:centre {settled} {tapped} /></div>
  {#if art}<Art close={leaveArt} />{/if}
  {#if band}{#key band}<Band {band} playing={bandPlays} similar={player.similar} play={playBand} rabbit={rabbitFrom} keep={{ count: changes.length, url: keepLink(changes) }} />{/key}{/if}
  {#if song && floating && !art && !band}<div id="front" aria-hidden="true" {...swipe}><b>{song.name}</b><span>{song.title}</span></div>{/if}
  {#if heard}<Bar mini={floating || art || !!band} started={!!player.song && !player.kept} {swipe} song={heard} {player} {floating} {back} {turn} play={() => { if (player.song) player.toggle(); else start(song); }} {flip} rate={(s, all) => rate.open(s, all)} feel={(s) => feel.open(s)} yolo={yoloButton} {nope} {sent} {undo} />{/if}
</div>

{#snippet yoloButton()}<button class="yolo" title="a random moment of a random compilation" aria-label="YOLO: a random moment of a random compilation" onclick={yolo}>{dropped && dropped === player.song ? 'again!' : 'YOLO'}</button>{/snippet}

{#snippet autoplay()}<button class="autoplay" role="switch" aria-checked={player.autoplay} title="keep playing what is next" onclick={() => flip('autoplay')}>autoplay<i></i></button>{/snippet}

{#if song && !art && !band}
  <section id="now" class="unseen" aria-label="This record" aria-live="polite"><h2 id="artist">{song.name}</h2><p id="song">{song.title}</p></section>
  <div id="about" {...swipe}>
    <p id="album">{[song.album !== song.title && song.album, song.year].filter(Boolean).join(', ')}</p>
    <div id="seek">{@render autoplay()}{#if player.shuffle}<button class="autoplay dice" role="switch" aria-checked={player.dice} title="ignore my grades" onclick={() => flip('dice')}>true random<i></i></button>{/if}<a id="find" target="_blank" rel="noopener" href={google}><Icon name="find" />Find this song</a>
      <button id="to-list" aria-label="Go to the full list" title="full list" onclick={() => index.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' })}><Icon name="list" /></button>
      {#if !(list?.artist && list === artists.get(song.by))}
        <button id="by" onclick={() => openArtist(song)}>{artists.get(song.by).songs.length > 1 ? `all ${artists.get(song.by).songs.length} by` : 'more by'} {song.name}</button>
      {/if}
    </div>
    <div id="acts">{#each sites as [name, url] (name)}<a target="_blank" rel="noopener" href={url}><Icon {name} />{name}</a>{/each}</div>
  </div>
{/if}

{#if art}<!-- only the picture -->{:else if band}
  {#key band}<Works {band} {artists} {all} {player} pick={start} {visit} {homesOf} {toPlaylist} rate={(s) => rate.open(s)} />{/key}
{:else if list === tofind}
  <Missing songs={missing} />
{:else if shown.length}
  <div id="index" bind:this={index}>
    <h2 id="cat-title">{list ? list.name : other(letter)}</h2>
    <div id="cat">
      {#each shown as s, i (s.id)}<SongRow song={s} number={list && i + 1} current={s === song} {pick} rate={(x) => rate.open(x)} />{/each}
    </div>
  </div>
{/if}

<Menu bind:this={menu} {own} {moods} {list} {art} {player} {flip} {visit} {playMood} {yolo} home={goHome} picture={() => { location.hash = 'art'; }}
  playlists={() => browse(list || find(store.get('list')) || home)} atoz={() => browse(null)} follows={() => bandList.open()} keep={() => { const some = [...unsaved(everySong), ...unsavedPages()]; return { count: some.length, url: keepLink(some) }; }} />
<Shelf bind:this={shelf} {own} {moods} {mine} {tofind} {volumes} {all} {list} {song} {player} {visit} {pick} rate={(s) => rate.open(s)} />
<Search bind:this={search} {all} lists={[...own, ...moods, ...mine, ...volumes]} {artists} {song} {player} {visit} pick={found} rate={(s) => rate.open(s)} />
<Rate bind:this={rate} {player} {flip} />
<Mood bind:this={feel} />
<Follows bind:this={bandList} {artists} {visit} />
<footer>the noise belongs to the bands. if a song stays with you, buy it from them.</footer>
