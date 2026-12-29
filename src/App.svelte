<script>
  import { onMount, tick, untrack } from 'svelte';
  import Crate from './lib/Crate.svelte';
  import Icon from './lib/Icon.svelte';
  import Bar from './lib/Bar.svelte';
  import Menu from './lib/Menu.svelte';
  import Rate from './lib/Rate.svelte';
  import Search from './lib/Search.svelte';
  import Missing from './lib/Missing.svelte';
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
  import { unsavedPages, wakeBands } from './lib/bands.svelte.js';
  import { mediaKeys } from './lib/keys.svelte.js';
  import { MOODS, RARE, moodsOf, oddsOf, loved, gradeOf, unsaved, renegade, sendAway, forgive, marksOf, putBack } from './lib/marks.svelte.js';
  import { store } from './lib/store.js';
  import { follow, rabbit, wake } from './lib/rabbit.svelte.js';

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
  const favorites = { n: 'favorites', name: 'Favorites', videos: [], empty: 'star a song to add it',
    get songs() { return all.filter(loved).sort((a, b) => loved(b).localeCompare(loved(a))); } };
  const best = { n: 'best', name: 'Best songs', videos: [], empty: 'grade a song to add it',
    get songs() { return all.filter(gradeOf).sort((a, b) => gradeOf(b) - gradeOf(a) || !!loved(b) - !!loved(a) || a.key.localeCompare(b.key, 'en')); } };
  const renegades = { n: 'renegade', name: 'Renegade Shoegaze', videos: [], empty: 'thumbs down a song to add it',
    get songs() { return all.filter(renegade).sort((a, b) => renegade(b).localeCompare(renegade(a))); } };
  const own = [favorites, best, renegades];
  // The songs you add yourself come first.
  const moods = MOODS.map((m) => ({ n: m, name: m[0].toUpperCase() + m.slice(1), mood: m, videos: [], empty: "set this mood on a song's page to add it",
    get songs() { return all.filter((s) => moodsOf(s).includes(m)).sort((a, b) => a.turn - b.turn); } }));
  const tofind = { n: 'to-find', name: 'Songs to find', videos: [], songs: missing };
  const everySong = new Map([...byId, ...missing.map((s) => [s.id, s])]);
  const bands = new Map([...artists.values()].map((a) => [a.n, a]));
  // Links to a band that turned out to be the same as another one.
  const moved = {};
  for (const [old, key] of Object.entries(SAME)) if (artists.has(key)) { bands.set('a/' + tiny(old), artists.get(key)); moved['artist/' + old] = artists.get(key); }
  const find = (n) => (n?.startsWith('like/') ? burrow(byId.get(n.slice(5))) : n?.startsWith('a/') ? bands.get(n) : n?.startsWith('artist/') ? artists.get(n.slice(7)) || moved[n] : [...own, ...moods, tofind, ...mine, ...volumes].find((p) => p.n === n || p.was === n));
  const homesOf = (s) => [...volumes, ...mine].filter((p) => p.songs.includes(s));
  const every = $derived([...artists.values()].filter((a) => a.songs.some((s) => player.playable(s))).sort((a, b) => a.songs[0].key.localeCompare(b.songs[0].key, 'en')));
  const playable = (songs) => songs.filter((s) => player.playable(s));

  /* ---------- pages ----------
     One rule everywhere: a cover plays, a name takes you there. The page of the song that plays follows the music, every other page stays.
       #            home            #90, #2e7q, #favorites, #all, #like/ID   a list
       #bands       every band      #a/ID   a band      #s/ID                                    a song
       #records     what plays, as records                    #art           shoegaze yourself */
  let page = $state.raw({ kind: 'home', at: '' });
  let menu, search, rate;
  function read() {
    const asked = decodeURIComponent(location.hash.slice(1));
    if (!asked) return { kind: 'home', at: '' };
    if (asked === 'art' || asked === 'records' || asked === 'bands') return { kind: asked, at: asked };
    if (asked === 'all') return { kind: 'list', at: asked, list: null };
    if (asked.startsWith('s/')) { const song = byId.get(asked.slice(2)); return song ? { kind: 'song', at: asked, song } : { kind: 'home', at: '' }; }
    // A link into a rabbit hole: the sounds have to be here first.
    if (asked.startsWith('like/') && !rabbit.ready && !rabbit.failed) { wake().then(() => { if (decodeURIComponent(location.hash.slice(1)) === asked) page = read(); }); return { kind: 'wait', at: asked }; }
    const list = find(asked);
    if (!list) return { kind: 'home', at: '' };
    // An old, long link gets its short name.
    if (list.n !== asked) history.replaceState(null, '', '#' + list.n);
    return { kind: list.artist ? 'band' : list === tofind ? 'tofind' : 'list', at: list.n, list };
  }
  // A new page starts at the top. The way back leads to where you were on it.
  const places = new Map();
  let clicked = false, before = '';
  async function route() {
    const next = read(), y = clicked ? 0 : places.get(next.at) || 0;
    clicked = false;
    if (next.at !== page.at && page.kind !== 'art' && page.kind !== 'records') before = page.at;
    page = next;
    await tick();
    scrollTo(0, y);
  }
  // The page of the song that plays goes along with the music: next song, next page, next address.
  // Any other page stays where it is.
  let played = null;
  $effect(() => {
    const now = player.song;
    untrack(() => {
      const last = played; played = now;
      if (!last || !now || last === now) return;
      const old = songLink(last).slice(1), at = songLink(now).slice(1);
      if (before === old) before = at;
      if (page.kind !== 'song' || page.song !== last) return;
      history.replaceState(null, '', '#' + at);
      clicked = true; route();
    });
  });
  // The photo page and the records close to the page that was open before.
  const leave = () => { location.hash = before; };
  const list = $derived(page.list ?? null), art = $derived(page.kind === 'art'), records = $derived(page.kind === 'records'), band = $derived(page.kind === 'band' ? page.list : null);
  $effect(() => { if (band) { wakeBands(); wake(); } });

  // A link holds about 250 changes. The rest shows up again after the first ones are saved.
  const changes = $derived([...unsaved(everySong), ...unsavedPages()]);
  const mineToo = $derived(['home', 'song', 'band', 'tofind'].includes(page.kind) || own.includes(list) || !!list?.mood);
  const keep = $derived({ count: mineToo ? changes.length : 0, url: `https://github.com/emersondemetrio/shoegaze/issues/new?title=wall&body=${encodeURIComponent(changes.slice(0, 250).join('\n'))}` });

  /* ---------- the records: what plays, and what is around it ---------- */
  const home = volumes[0];
  const heard = $derived(player.song || home.songs.find((s) => player.playable(s))); // before the first song, the player offers one
  const line = $derived(playable(player.song ? player.queue : home.songs));
  let crate = $state(), centre = $state(0), touched = 0;
  const front = $derived(line[centre] || heard);
  // The records follow the music. If you are looking at another one, they wait until the next song.
  const looking = () => Date.now() - touched < 20000;
  $effect(() => { if (!records || !crate) return; const some = line; untrack(() => { touched = 0; crate.reset(Math.max(0, some.indexOf(heard))); }); });
  $effect(() => { const i = line.indexOf(heard); if (records && crate && i >= 0) untrack(() => { if (!looking()) crate.go(i); }); });
  const settled = (i) => { touched = line[i] === player.song ? 0 : Date.now(); };
  const look = (i) => { i = Math.max(0, Math.min(line.length - 1, i)); settled(i); crate.go(i); };
  const tapped = (i) => { touched = 0; if (player.song) play(line[i], player.queue, player.list); else play(line[i], home.songs, home); crate.go(i); };
  function keys(e) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.target.id !== 'crate' || (!by && e.key !== 'Enter')) return;
    e.preventDefault();
    if (by) look(centre + by); else tapped(centre);
  }
  // The video: on its record, on the page of its song, or in the player.
  let screenSeen = $state(false);
  const place = $derived(records && front === player.song ? 'row' : page.kind === 'song' && page.song === player.song && screenSeen ? 'page' : 'bar');

  /* ---------- playing: only a click plays or changes the song ---------- */
  function play(s, songs, p) {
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
  const playHeard = () => { if (player.song) player.toggle(); else play(heard, home.songs, home); };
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
  const bandPlays = $derived(!!band && player.going && band.songs.includes(player.song));
  const bandSong = () => (band.songs.includes(player.song) ? player.song : band.songs.find((s) => player.flows(s)) || band.songs[0]);
  const playBand = () => play(bandSong(), band.songs, band);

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
    if (!player.song) { const [s, p] = player.shuffle ? anySong() : [home.songs.filter((x) => player.flows(x))[by > 0 ? 1 : 0], home]; if (s) play(s, p.songs, p); return; }
    if (by < 0 && past.at(-1)?.to === player.song) { const x = past.pop(); hop(x.song, x.queue, x.list); } else if (!player.turn(by)) playBeyond(by);
  }
  mediaKeys(player, turn);
  // Random is a switch. It plays nothing by itself: it makes the next song any song from any playlist.
  // Your grades weigh in, unless true random is on.
  function weighted(songs) {
    const odds = songs.map((s) => oddsOf(s, player.dice));
    let left = Math.random() * odds.reduce((a, b) => a + b, 0);
    return songs[odds.findIndex((o) => (left -= o) < 0)] || songs.at(-1);
  }
  function anySong(here = player.list) {
    // Inside a mood it stays in that mood.
    const everywhere = here?.mood ? [here] : [...volumes, ...mine], pool = [...new Set(everywhere.flatMap((p) => p.songs))].filter((s) => player.flows(s));
    // Not the ones you just heard. A short list has a short memory, or the low grades would have to fill in.
    const late = new Set(past.slice(-Math.min(60, Math.ceil(pool.length * 0.12))).map((x) => x.song));
    const some = pool.filter((s) => s !== player.song && !late.has(s));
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
    hop(s, p.songs, p);
  }
  function hop(s, songs, p, from) { player.setQueue(songs, p); player.play(s, from); }
  const past = []; // where random came from, so previous leads back
  player.onshuffle = () => {
    const [s, p] = anySong();
    if (!s) return false;
    past.push({ song: player.song, queue: player.queue, list: player.list, to: s });
    if (!player.list) hop(s, all, null); else hop(s, p.songs, p);
    return true;
  };
  // YOLO: a random second of a random compilation. The page stays where it is.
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
      player.setQueue(p.songs, p); player.play(s, from);
      return;
    }
  }
  // Thumbs down: off to Renegade Shoegaze, and on to what is next. A second press forgives. It can be undone for a few seconds.
  let sent = $state.raw(null), sentUntil;
  function nope(s = heard) {
    if (renegade(s)) { forgive(s); player.say('removed from Renegade Shoegaze'); return; }
    const x = { song: s, marks: marksOf(s), on: player.song === s && { queue: player.queue, list: player.list, time: player.time } };
    sendAway(s);
    // Chains that were made before could still have it.
    for (const [id, p] of holes) if (p !== player.list && p !== list) holes.delete(id);
    if (x.on) turn(1);
    sent = x; clearTimeout(sentUntil); sentUntil = setTimeout(() => { sent = null; }, 7000);
  }
  function undo() {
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
    history.scrollRestoration = 'manual';
    page = read(); remember();
    const hands = ['pointerdown', 'keydown', 'wheel', 'touchmove'], touch = (e) => { if (touched && e.target.closest?.('#stage')) touched = Date.now(); };
    for (const h of hands) addEventListener(h, touch, { passive: true });
    return () => { for (const h of hands) removeEventListener(h, touch); };
  });
  // A click on a link to the page you are on goes to its top.
  function follows(e) {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    clicked = true;
    if (decodeURIComponent(a.hash) === decodeURIComponent(location.hash)) { clicked = false; e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); }
  }
  const openRate = (s, more) => rate.open(s, more);
  // A swipe over the names flips the records too, because the video covers them on a phone.
  let down = null;
  const swipe = {
    ontouchstart: (e) => { down = e.touches[0]; },
    ontouchend: (e) => { const t = e.changedTouches[0], x = t.clientX - down?.clientX, y = t.clientY - down?.clientY; if (Math.abs(x) > 45 && Math.abs(x) > 2 * Math.abs(y)) look(centre + (x < 0 ? 1 : -1)); },
  };
</script>

<svelte:window onhashchange={route} onkeydown={keys} onclick={follows} onscroll={() => { places.set(page.at, scrollY); }} />

<div id="sky" class={[page.kind, { art }]} data-mood={list?.mood}>
  <Sky mood={list?.mood} />
  <header>
    <button id="menu-open" aria-label="Menu" aria-haspopup="dialog" onclick={() => menu.open()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 8h18M3 16h12" /></svg></button>
    <h1><a href="#">shoegaze</a></h1>
    {#if art || records}<button id="leave" aria-label="Close" title="close" onclick={leave}><Icon name="close" /></button>
    {:else}<button id="search-open" aria-label="Search" title="search" aria-haspopup="dialog" onclick={() => search.open()}><Icon name="find" /></button>{/if}
  </header>
  <!-- Always here, because the video lives in it. Only the records page shows the records. -->
  <div id="stage" class={{ away: !records }}><Crate bind:this={crate} songs={records ? line : []} {player} {place} bind:centre {settled} {tapped} /></div>
  {#if records}
    <div id="front" class={{ other: front !== player.song }} {...swipe}><a class="t" href={songLink(front)}>{front.title}</a><a class="b" href={bandLink(front)}>{front.name}</a>
      <p>{#if player.song}from {#if player.list}<a href="#{player.list.n}">{player.list.name}</a>{:else}<a href="#all">all songs</a>{/if}{:else}<a href="#{home.n}">{home.name}</a>{/if}</p></div>
  {:else if art}<Art close={leave} />
  {:else if page.kind === 'home'}<!-- below -->
  {:else if band}{#key band}<Band {band} playing={bandPlays} similar={player.similar && band.songs.includes(player.song)} play={playBand} rabbit={() => similarTo(bandSong(), band.songs, band)} {keep} />{/key}
  {:else if page.kind === 'tofind'}<Top name="Songs to find" {keep}>{#snippet sub()}{missing.length} songs{/snippet}</Top>
  {:else if page.kind === 'wait'}<Top name="loading" />{/if}
  <div id="page">
    {#if page.kind === 'home'}<Home song={player.song} {player} {own} {moods} {mine} {volumes} {tofind} {artists} {every} play={playHeard} {playList} {playMood} {yolo} {flip} {keep} />
    {:else if page.kind === 'bands'}<Bands bands={every} {player} {playList} {keep} />
    {:else if page.kind === 'list'}{#key list}<List {list} songs={playable(list ? list.songs : all)} {player} play={() => playList(list)} playSong={(s) => play(s, list ? list.songs : all, list)} {flip} rate={openRate} {keep} empty={list?.empty || ''} />{/key}
    {:else if page.kind === 'song'}{#key page.song}<Song song={page.song} {player} {all} homes={homesOf(page.song)} sites={sitesOf(page.song)} google={google(page.song)} play={() => playSong(page.song)} {playSong} similar={() => { const p = homesOf(page.song)[0] || null; similarTo(page.song, p ? p.songs : all, p); }} nope={() => nope(page.song)} rate={openRate} {keep} bind:seen={screenSeen} />{/key}
    {:else if band}{#key band}<Works {band} {artists} {all} {player} pick={(s) => play(s, band.songs, band)} {playList} rate={openRate} {homesOf} />{/key}
    {:else if page.kind === 'tofind'}<Missing songs={missing} />{/if}
  </div>
  <Bar open={records} big={records && front === heard} grow={() => { if (records) { touched = 0; crate.go(line.indexOf(heard)); } else location.hash = 'records'; }} started={!!player.song && !player.kept} song={heard} {player} {turn} play={playHeard} {flip} rate={openRate} {yolo} nope={() => nope()} {sent} {undo} {leave} />
</div>

<Menu bind:this={menu} {own} {moods} at={page.at} {player} {flip} {playMood} {yolo} keep={() => ({ ...keep, count: changes.length })} />
<Search bind:this={search} {all} lists={[...own, ...moods, ...mine, ...volumes]} {artists} {player} pick={playSong} rate={openRate} />
<Rate bind:this={rate} {player} {flip} />
