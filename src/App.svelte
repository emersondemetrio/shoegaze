<script>
  import Button from './lib/Button.svelte';
  import { onMount, untrack } from 'svelte';
  import Watch from './lib/Watch.svelte';
  import Person from './lib/Person.svelte';
  import { person, meet, listBy } from './lib/people.svelte.js';
  import Crate from './lib/Crate.svelte';
  import Bar from './lib/Bar.svelte';
  import Missing from './lib/Missing.svelte';
  import View from './lib/View.svelte';
  import Top from './lib/Top.svelte';
  import Song from './lib/Song.svelte';
  import Story from './lib/Story.svelte';
  import { ofBand } from './lib/stories.svelte.js';
  import Band from './lib/Band.svelte';
  import Works from './lib/Works.svelte';
  import Rabbit from './lib/Rabbit.svelte';
  import Sky from './lib/Sky.svelte';
  import { colors, wearSong } from './lib/colors.svelte.js';
  import { songLook } from './lib/looks.svelte.js';
  import Art from './lib/Art.svelte';
  import { Player } from './lib/player.svelte.js';
  import { SAME, artistKey, tiny, bandLink, songLink } from './lib/catalog.js';
  import { unsavedBands, settleBands, bandsChanged, everyFollow, wakeBands, bandLines } from './lib/bands.svelte.js';
  import { mediaKeys } from './lib/keys.svelte.js';
  import { songsOf } from './lib/split.js';
  import { leave, setSplit, MOODS, RARE, moodsOf, oddsOf, loved, gradeOf, unsaved, settle, everything, lovedThere, gradeShown, renegade, sendAway, forgive, removed, takeOut, marksOf, putBack, asLines } from './lib/marks.svelte.js';
  import { listens, listenCount } from './lib/listens.svelte.js';
  import History from './lib/History.svelte';
  import About from './lib/About.svelte';
  import Book from './lib/Book.svelte';
  import BookIntro from './lib/BookIntro.svelte';
  import { letterAt } from './lib/book.js';
  import { countPlays, mostPlayed, neverFinished, playsOf, said, starts } from './lib/plays.svelte.js';
  import Add from './lib/Add.svelte';
  import { syncPlayers, taking } from './lib/sync.svelte.js';
  import { account, startAccount, save, keepVideo, ask as askDatabase } from './lib/account.svelte.js';
  import { SERVER, me, wall as said_ } from './lib/wall.svelte.js';
  import Account from './lib/Account.svelte';
  import Join from './lib/Join.svelte';
  import AddLink from './lib/AddLink.svelte';
  import Split from './lib/Split.svelte';
  import Head from './desk/Head.svelte';
  import Home from './desk/Home.svelte';
  import Library from './desk/Library.svelte';
  import List from './desk/List.svelte';
  import PHome from './phone/Home.svelte';
  import PLibrary from './phone/Library.svelte';
  import PList from './phone/List.svelte';
  import PSearch from './phone/Search.svelte';
  import PHead from './phone/Head.svelte';
  import PFull from './phone/Full.svelte';
  import PFoot from './phone/Foot.svelte';
  import PSheet from './phone/Sheet.svelte';
  import './phone/phone.css';
  import './desk/desk.css';
  import './lib/moods.css';
  import './lib/modal.css';
  import Note from './lib/Note.svelte';
  import { phone } from './lib/phone.svelte.js';
  import { need, ask } from './lib/join.svelte.js';
  import { startLists, siteLists, ownLists, makeList, throwAway, bringBack, wantList, unsavedLists, settleLists } from './lib/lists.svelte.js';
  import Links from './lib/Links.svelte';
  import { sourcesOfBand, moreOfBand } from './lib/links.js';
  import { aboutBand, follows } from './lib/bands.svelte.js';
  import { go, here as here_, linkTo, rename } from './lib/road.js';
  import { store } from './lib/store.js';
  import { follow, rabbit, wake } from './lib/rabbit.svelte.js';

  let { catalog } = $props();
  // svelte-ignore state_referenced_locally
  const { all, missing, byId, artists, volumes, blocked, gone, wholes, latest } = catalog;
  // svelte-ignore state_referenced_locally
  startLists(catalog);
  const mine = $derived([...ownLists(), ...siteLists()]); // every playlist that is not a compilation
  const player = new Player(blocked);
  countPlays(player);

  player.repeat = { on: 'one', one: 'one', list: 'list' }[store.get('repeat')] || ''; // it was only on or off before
  player.shuffle = { on: 'all', all: 'all', list: 'list' }[store.get('shuffle')] || ''; // it was only on or off before
  player.dice = store.get('dice') === 'on';
  player.similar = store.get('similar') === 'on' && !player.shuffle;
  const flip = (what) => {
    player[what] = !player[what]; store.set(what, player[what] ? 'on' : 'off');
    // Random and the rabbit both choose the next song, so only one of them can be on.
    if (what !== 'similar') return;
    if (player.similar) { if (player.shuffle) random(''); dig(); } else climbOut();
  };

  // Random: '' plays in order, 'list' takes any song of the playlist, 'all' is "any song", which you play like a playlist. None of them ever stops.
  // Random and the rabbit both choose the next song, so only one of them can be on.
  function random(to) {
    player.shuffle = to; store.set('shuffle', to || 'off');
    if (to && player.similar) flip('similar');
  }

  /* ---------- lists ---------- */
  const here = () => all.filter((s) => !removed(s));
  const guest = () => me.who === 'guest';
  const byStar = (star) => here().filter(star).sort((a, b) => star(b).localeCompare(star(a)));
  const byGrade = (grade, star) => here().filter(grade).sort((a, b) => grade(b) - grade(a) || !!star(b) - !!star(a) || a.key.localeCompare(b.key, 'en'));
  // Emerson's favorites are the site's. Who has an account starts with a copy, and changes only that.
  const favorites = { n: 'favorites', icon: 'starred', videos: [], empty: 'Star a song to add it.', get name() { return guest() ? 'Favorites (Editorial)' : 'Favorites'; },
    get songs() { return byStar(guest() ? lovedThere : loved); } };
  const editorial = { n: 'editorial', icon: 'starred', name: 'Favorites (Editorial)', videos: [], empty: 'Nothing yet.', get songs() { return byStar(lovedThere); } };
  const best = { n: 'best', icon: 'rank', videos: [], empty: 'Grade a song to add it.', ranked: true, get name() { return guest() ? 'Best Songs (Editorial)' : 'Best Songs'; },
    get songs() { return byGrade(gradeShown, guest() ? lovedThere : loved); } };
  const renegades = { n: 'renegade', icon: 'noped', name: 'Renegade Shoegaze', videos: [], empty: 'Dislike a song to add it.',
    get songs() { return here().filter(renegade).sort((a, b) => renegade(b).localeCompare(renegade(a))); } };
  const most = { n: 'most-played', icon: 'plays', name: 'Most Played', videos: [], empty: 'Songs you play show up here.', note: said,
    get songs() { return mostPlayed(here()); } };
  const never = { n: 'never-finished', icon: 'unplayed', name: 'Never Finished', videos: [], empty: 'Songs you start 3 times and never finish show up here.', note: starts,
    get songs() { return neverFinished(here()); } };
  // Every play, the latest first. A playlist that repeats itself.
  const heardAll = $derived(listens().map(([id, at]) => ({ song: byId.get(id), at })).filter((x) => x.song && !removed(x.song) && player.playable(x.song)));
  const diary = { n: 'history', icon: 'clock', name: 'History', videos: [], empty: 'Songs you play show up here.', get songs() { return heardAll.map((x) => x.song); }, get says() { const n = listenCount(); return n ? `${n.toLocaleString('en')} ${n === 1 ? 'play' : 'plays'}` : ''; } };
  function playFrom(i) {
    const songs = diary.songs, s = songs[i];
    if (s === player.song) { player.toggle(); return; }
    orderly(); player.setQueue(songs, diary, i); player.play(s);
  }
  // What came last, from the links that were added. It fills itself: always the last hundred.
  const added = { n: 'just-added', icon: 'plus', name: 'Just Added', videos: [], empty: 'New songs show up here.', get songs() { return latest.filter((s) => !removed(s) && player.playable(s)).slice(0, 100); } };
  const own = $derived([favorites, ...(me.who === 'member' ? [editorial] : []), best, ...(added.songs.length ? [added] : []), diary, most, never, ...(guest() ? [] : [renegades])]);
  // The songs you add yourself come first.
  const moods = MOODS.map((m) => ({ n: m, name: m[0].toUpperCase() + m.slice(1), mood: m, videos: [], empty: "Set this mood on a song's page to add it.",
    get songs() { return here().filter((s) => moodsOf(s).includes(m)).sort((a, b) => a.turn - b.turn); } }));
  const unfound = { n: 'to-find', name: 'Songs to Find', videos: [], songs: missing };
  const everySong = new Map([...byId, ...[...missing, ...gone, ...wholes.values()].map((s) => [s.id, s])]);
  const bands = new Map([...artists.values()].map((a) => [a.n, a]));
  // Links to a band that turned out to be the same as another one.
  const moved = {};
  for (const [old, key] of Object.entries(SAME)) if (artists.has(key)) { bands.set('a/' + tiny(old), artists.get(key)); moved['artist/' + old] = artists.get(key); }
  const find = (n) => (n?.startsWith('@') ? listBy(n) : n?.startsWith('like/') ? burrow(byId.get(n.slice(5))) : n?.startsWith('a/') ? bands.get(n) : n === 'editorial' ? editorial : n?.startsWith('artist/') ? artists.get(n.slice(7)) || moved[n] : [...own, ...moods, unfound, ...mine, ...volumes].find((p) => p.n === n || p.was === n));
  // The liner notes that are about something that is here, the latest first.
  const notes = $derived(Object.entries(said_.stories).map(([about, x]) => {
    const band = about[0] === 'b' ? artists.get(about.slice(2)) : null, song = band ? band.songs[0] : byId.get(about.slice(2));
    return song && { about, band, song, text: x.text, at: x.at };
  }).filter(Boolean).sort((a, b) => b.at.localeCompare(a.at)));
  const homesOf = (s) => [...volumes, ...mine].filter((p) => p.songs.includes(s));
  // What the page of a song or a band shows: every list it is in, Favorites, Best Songs and the moods too. Not History: every song you open was played. homesOf is only where it plays from.
  const listsOf = (...some) => [...own, ...moods, ...mine, ...volumes].filter((p) => p !== diary && some.some((s) => p.songs.includes(s)));
  const every = $derived([...artists.values()].filter((a) => a.songs.some((s) => player.playable(s))).sort((a, b) => a.songs[0].key.localeCompare(b.songs[0].key, 'en')));
  const playable = (songs) => songs.filter((s) => player.playable(s));

  /* ---------- pages ----------
     One rule everywhere: a cover plays, a name takes you there. The page goes where the music goes (View.svelte).
       #            home            #90, #2e7q, #favorites, #all, #like/ID   a list
       #bands       every band      #a/ID   a band      #s/ID                                    a song
       #book        the Yellow Book, every band out there      #book/i   its letter I
       #records     what plays, as records                    #art           shoegaze yourself */
  let page = $state.raw({ kind: 'home', at: '' });
  let view = $state();
  function read(asked) {
    if (!asked) return { kind: 'home', at: '' };
    if (['library', 'bands', 'compilations'].includes(asked)) return { kind: 'library', at: asked };
    if (asked === 'search' || asked === 'book') return { kind: asked, at: asked };
    if (/^book\/([a-z]|other)$/i.test(asked)) return { kind: 'book', at: asked.toLowerCase(), letter: letterAt(asked) };
    if (asked === 'art' || asked === 'records') return { kind: asked, at: asked };
    if (asked === 'account' || asked === 'admin' || asked === 'signin' || asked.startsWith('sync')) return { kind: 'account', at: 'account' };
    if (asked === 'about' || (asked === 'add' && account.admin)) return { kind: asked, at: asked };
    if (asked === 'all') return { kind: 'list', at: asked, list: null };
    // The album is gone, its first song is there.
    if (asked.startsWith('s/') && wholes.has(asked.slice(2))) { const [first] = wholes.get(asked.slice(2)).songs; rename('s/' + first.id, true); asked = 's/' + first.id; }
    if (asked.startsWith('s/')) { const song = byId.get(asked.slice(2)); return song && !removed(song) ? { kind: 'song', at: asked, song } : { kind: 'home', at: '' }; }
    // Somebody's page, or a playlist on it. That one has to be asked for first.
    if (asked.startsWith('@')) {
      const at = asked.toLowerCase(), [by, id] = at.slice(1).split('/');
      if (id && person(by) === undefined) { meet(by).then((ok) => { if (ok && here_() === asked) view.open(); }); return { kind: 'wait', at: asked }; }
      const shared = id && listBy(at);
      return shared ? { kind: 'list', at, list: shared } : { kind: 'person', at: '@' + by, name: by };
    }
    // A link into a rabbit hole: the sounds have to be here first.
    if (asked.startsWith('like/') && !rabbit.ready && !rabbit.failed) { wake().then(() => { if (here_() === asked) view.open(); }); return { kind: 'wait', at: asked }; }
    const list = find(asked);
    // /emerson is /@emerson, when nothing else has that name.
    if (!list && /^[\w-]{3,20}$/.test(asked)) {
      const name = asked.toLowerCase();
      if (person(name)) return { kind: 'person', at: asked, name };
      if (person(name) === undefined) { meet(name).then(() => { if (here_() === asked) { if (!person(name)) go('', true); view.open(); } }); return { kind: 'wait', at: asked }; }
    }
    if (!list) return { kind: 'home', at: '' };
    // An old, long link gets its short name.
    if (list.n !== asked) rename(list.n, true);
    return { kind: list.artist ? 'band' : list === unfound ? 'tofind' : list === diary ? 'history' : 'list', at: list.n, list };
  }
  const list = $derived(page.list ?? null), art = $derived(page.kind === 'art'), records = $derived(page.kind === 'records'), band = $derived(page.kind === 'band' ? page.list : null);
  $effect(() => { if (band) { wakeBands(); wake(); } if (page.kind === 'account') wakeBands(); });

  // A link holds about 250 changes. The rest shows up again after the first ones are saved.
  const wall = (lines) => `https://github.com/emersondemetrio/shoegaze.io/issues/new?title=wall&body=${encodeURIComponent(lines.join('\n'))}`;
  // Your changes go to the database by themselves.
  const admin = $derived(account.admin), news = $derived({ songs: unsaved(everySong), bands: unsavedBands(), lists: unsavedLists() });
  const size = $derived(Object.values(news).reduce((n, x) => n + Object.keys(x).length, 0));
  keepVideo(player);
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
  // Before the first song the player offers one: what the link is about, or any song of any compilation. Never the same start twice.
  const [lead, firstList] = (() => {
    const at = here_(), song = byId.get(at.slice(2)) || wholes.get(at.slice(2))?.songs[0], good = (p) => p.songs.filter((s) => player.flows(s) && !renegade(s)), any = (some) => some[Math.floor(Math.random() * some.length)];
    if (at.startsWith('s/') && song && player.playable(byId.get(song.id))) return [byId.get(song.id), homesOf(byId.get(song.id))[0] || null];
    const open = at && !at.startsWith('like/') && find(at);
    if (open && good(open).length) return [good(open)[0], open];
    const p = any(volumes.filter((x) => good(x).length)) || volumes[0];
    return [any(good(p)) || all.find((s) => player.playable(s)), p];
  })();
  const firstSongs = firstList ? firstList.songs : all;
  const heard = $derived(player.song || (player.playable(lead) ? lead : firstSongs.find((s) => player.playable(s))));
  // Auto: the site wears the colors of the song. The first song dresses it at once, the next ones after ten seconds, so skipping does not flash.
  let dressed = null;
  $effect(() => {
    const s = player.song;
    if (!colors.auto) { dressed = null; return; }
    if (!s) return;
    const look = songLook(s), wear = () => { dressed = s; wearSong(look); };
    if (!dressed || dressed === s) { wear(); return; }
    if (!player.going) return;
    const wait = setTimeout(wear, 10000);
    return () => clearTimeout(wait);
  });
  const line = $derived([...new Set(playable(player.song ? player.queue : firstSongs))]);
  let crate = $state(), centre = $state(0), touched = 0;
  const front = $derived(line[centre] || heard);
  // The records follow the music. If you are looking at another one, they wait until the next song.
  const looking = () => Date.now() - touched < 20000;
  $effect(() => { if (!records || !crate) return; const some = line; untrack(() => { touched = 0; crate.reset(Math.max(0, some.indexOf(heard))); }); });
  $effect(() => { const i = line.indexOf(heard); if (records && crate && i >= 0) untrack(() => { if (!looking()) crate.go(i); }); });
  const settled = (i) => { touched = line[i] === player.song ? 0 : Date.now(); };
  const look = (i) => { i = Math.max(0, Math.min(line.length - 1, i)); settled(i); crate.go(i); };
  const tapped = (i) => { touched = 0; if (player.song) play(line[i], player.queue, player.list); else play(line[i], firstSongs, firstList); crate.go(i); };
  function keys(e) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.target.id !== 'crate' || (!by && e.key !== 'Enter')) return;
    e.preventDefault();
    if (by) look(centre + by); else tapped(centre);
  }
  // The video: on its record, on the page of its song, or in the player.
  const place = $derived((phone.on && records) || (records && player.big && front === player.song) || (player.big && player.seen && page.kind === 'song' && page.song === player.song) ? 'full' : 'bar'); // the covers are the picture, the video is small in the player until you ask for it

  /* ---------- playing: only a click plays or changes the song ---------- */
  function play(s, songs, p, stay) { // stay: the page does not go to the song
    if (!stay) view.choose();
    if (s === player.song) { player.toggle(); return; }
    player.setQueue(songs, p);
    if (player.play(s) && player.where === 'bandcamp') go(songLink(s)); // its own play button is there
  }
  // A song on its own: what follows comes from a playlist it is in.
  function playSong(s) {
    if (s === player.song) { player.toggle(); return; }
    const p = homesOf(s)[0] || null;
    play(s, p ? p.songs : all, p);
  }
  // The play button of the player. Only the page of another song goes along.
  const playHeard = () => { const stay = page.kind !== 'song'; if (player.kept && !stay) view.choose(); if (player.song) player.toggle(); else play(heard, firstSongs, firstList, stay); };
  function playList(p) {
    const songs = p ? p.songs : all;
    if (player.isOn(p)) { player.toggle(); return; }
    if (p?.mood) { playMood(p); return; }
    const some = songs.filter((s) => player.flows(s)), s = player.shuffle ? weighted(some) : some[0];
    if (s || playable(songs)[0]) play(s || playable(songs)[0], songs, p);
  }
  // What the rabbit says: some Alice, some Matrix. The first time it says what it does, and once in a while something else. When something went wrong, dig() said that already.
  function rabbitSays() {
    const on = player.similar, times = Number(store.get('followed')) || 0, rare = times > (on ? 0 : 1) && Math.random() < 1 / 6;
    if (on) store.set('followed', times + 1);
    if (on && player.note) return;
    player.say(on ? (!times ? 'Following the rabbit. The next songs sound like this one.' : rare ? ['Knock, knock.', 'Down the rabbit hole.'][Math.random() * 2 | 0] : 'Following the rabbit.') : rare ? 'You took the blue pill.' : 'No longer following the rabbit.');
  }
  // A press on one of the buttons. Random or a playlist can turn the rabbit off too, and then it says nothing.
  const press = (what) => { if (what === 'similar') player.note = ''; flip(what); if (what === 'similar') rabbitSays(); };
  // Similar to one song, from its line or its menu: it plays, and what follows sounds like it.
  function similarTo(s, songs, p) {
    if (player.similar && player.song === s) { press('similar'); return; }
    if (player.song !== s) play(s, songs, p);
    if (player.similar) dig(); else press('similar');
  }
  // There is one rabbit. It is on or off everywhere, whatever page you are on, and the song that plays goes on. With no song yet, it starts on this page.
  function leap(s, songs, p) {
    if (!player.song) { similarTo(s, songs, p); return; }
    press('similar');
  }
  const songOf = (band) => (band.songs.includes(player.song) ? player.song : band.songs.find((s) => player.flows(s)) || band.songs[0]);

  // There is always something next. Past the end a compilation leads to the next one, unless the playlist repeats, and any other list starts again.
  // Before the start it is the same the other way round.
  function beyond(by, from, songs, last) {
    const edge = (list) => { const some = list.filter((x) => player.flows(x)); return by > 0 ? some[0] : some.at(-1); };
    if (volumes.includes(from) && player.repeat !== 'list') {
      for (let k = 1; k <= volumes.length; k++) {
        const p = volumes[(volumes.indexOf(from) + by * k + volumes.length * k) % volumes.length], s = edge(p.songs);
        if (s) return [p, s];
      }
    }
    const s = edge(songs);
    if (s && (s !== last || player.repeat === 'list')) return [from, s];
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
  // Back goes to the start of the song first. Pressed again right there, it is the song before. straight: that one at once.
  function turn(by, straight) {
    if (by < 0 && !straight && player.song && player.time > 3) { player.seek(0); if (player.time < 1) return; }
    view.choose();
    if (!player.song) { const [s, p] = player.shuffle === 'all' ? anySong() : player.shuffle ? [fresh(firstSongs), firstList] : [by > 0 && upNext || heard, firstList]; if (s) play(s, p ? p.songs : all, p); return; }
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
    if (renegade(s)) { forgive(s); player.say('Removed from Renegade Shoegaze.'); return; }
    const x = { song: s, marks: marksOf(s), on: player.song === s && { queue: player.queue, list: player.list, time: player.time } };
    sendAway(s);
    // Chains that were made before could still have it.
    for (const [id, p] of holes) if (p !== player.list && p !== list) holes.delete(id);
    if (x.on) turn(1);
    tell({ ...x, said: 'Disliked' }, 5);
  }
  function tell(x, seconds) { sent = { ...x, seconds }; clearTimeout(sentUntil); sentUntil = setTimeout(() => { sent = null; }, seconds * 1000); }
  // Not shoegaze: gone from every list at once. Only for the admin, and it is saved in the database like a star.
  function notShoegaze(s) {
    const x = { song: s, marks: marksOf(s), said: 'Removed from the Site', on: player.song === s && { queue: player.queue, list: player.list, time: player.time } };
    takeOut(s);
    for (const [id, p] of holes) if (p !== player.list && p !== list) holes.delete(id);
    if (x.on) { view.choose(); turn(1); } else if (page.song === s) go(homesOf(s)[0]?.n ?? '', true);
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
    if (!rabbit.ready) { if (!rabbit.failed) wake().then(() => { if (rabbit.ready) dig(); else player.say('The rabbit got away. Try again.'); }); return; }
    const came = player.list?.like ? player.list.came : player.list, p = burrow(player.song, before);
    if (!p) { player.say('The rabbit doesn\'t know this song. It starts with the next one.'); return; }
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
  $effect(() => { if (player.song) untrack(() => { if (!taking) dig(); }); }); // on another device the chain is made there

  /* ---------- an album in one video ---------- */
  let splitter = $state();
  const wholeOf = (s) => wholes.get(s.whole) || s;
  const cuttable = (s) => (s.whole || s.videos.some((x) => !x.on && !(x.e && x.e - x.t < 600)) ? wholeOf(s) : null);
  // Plays it from a second of the video, split or not.
  function playAt(whole, second) {
    const some = whole.songs?.map((s) => byId.get(s.id)).filter(Boolean) || [byId.get(whole.id)], at = (s) => s.videos[0].t;
    const s = [...some].reverse().find((x) => at(x) <= second) || some[0], p = homesOf(s)[0] || null;
    view.choose();
    player.setQueue(some.length > 1 ? some : p ? p.songs : all, p);
    player.play(s, Math.max(0, second - at(s)));
  }
  // A song from a YouTube link that is not saved yet, from its second, or from another second of the video. Nothing follows it.
  function playAt1(r, second) {
    const s = { id: r.song, artist: r.artist || '', name: r.artist || '', title: r.title || '', by: artistKey(r.artist || ''), links: {}, artistLinks: {}, guess: [], videos: [{ v: r.v, t: r.t, e: r.e || undefined }] };
    if (second === undefined && player.song?.id === s.id) { player.toggle(); return; }
    justThis(); player.setQueue([s], null); player.play(s, Math.max(0, (second ?? r.t) - r.t));
  }
  // The songs are made when the site loads, so it loads again, on the first one.
  async function saveSplit(whole, split) {
    setSplit(whole, split);
    if (SERVER) await Promise.race([save(), new Promise((r) => { setTimeout(r, 6000); })]);
    store.set('last', JSON.stringify({ id: split ? songsOf(whole, split)[0].id : whole.id, list: player.list?.n ?? 'all', time: 0, length: 0 }));
    location.replace(linkTo('s/' + whole.id));
  }

  /* ---------- the last visit ---------- */
  // Every second, so a refresh costs nothing.
  const second = $derived(Math.floor(player.time));
  $effect(() => {
    if (player.song && !player.kept) store.set('last', JSON.stringify({ id: player.song.id, list: player.list ? player.list.n : 'all', time: second, length: Math.round(player.length) }));
  });
  let linked = false;
  syncPlayers(player, { find: (n) => find(n), song: (id) => byId.get(id), linked: () => linked });
  function remember() {
    let last, again = false;
    // The same tab goes on where it was. A new visit starts with another song.
    try { again = !!sessionStorage.getItem('shoegaze.here'); sessionStorage.setItem('shoegaze.here', '1'); } catch { /* private window */ }
    if (!again) return;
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
  // A link to a moment (/s/ID?t=83): the song waits there, and a click plays it.
  function moment() {
    const at = Number(new URLSearchParams(location.search).get('t')), s = page.song;
    if (!(at > 0) || !s) return false;
    rename(page.at, true);
    const p = homesOf(s)[0] || null, x = player.pick(s), length = x?.e ? x.e - x.t : 0;
    player.setQueue(p ? p.songs : all, p);
    return player.keep(s, length && at > length - 5 ? 0 : at, length);
  }
  // The tab says what plays (Song • Band), and what page this is when nothing plays (Page | Shoegaze).
  const PAGES = { library: 'Playlists', bands: 'Bands', compilations: 'Compilations', records: 'Records', art: 'Shoegaze Yourself', search: 'Search', book: 'The Yellow Book', account: 'Account', about: 'About', add: 'Add', all: 'All Songs' };
  $effect(() => {
    const s = player.going ? player.song : null, name = page.song ? `${page.song.title} by ${page.song.name}` : page.list?.name || (page.kind === 'person' ? '@' + page.name : PAGES[page.kind === 'book' ? 'book' : page.at]);
    document.title = s ? `${s.title} • ${s.name}` : name ? `${name} | Shoegaze` : 'Shoegaze';
  });
  onMount(() => {
    if (moment()) linked = true; else remember();
    const hands = ['pointerdown', 'keydown', 'wheel', 'touchmove'], touch = (e) => { if (touched && e.target.closest?.('#stage')) touched = Date.now(); };
    for (const h of hands) addEventListener(h, touch, { passive: true });
    return () => { for (const h of hands) removeEventListener(h, touch); };
  });
  let sheet = $state(), addLink = $state();
  // Everything you can do with a song goes through here, from any page.
  const openRate = (s, what = 'song') => { if (what === 'nope') nope(s); else if (what === 'similar') soundLike(s); else sheet.open(what, s); };
  const soundLike = (s) => { const p = homesOf(s)[0] || null; similarTo(s, p ? p.songs : all, p); };

  /* ---------- playing a playlist, any song, or a song ---------- */
  let editing = $state(false), into = $state.raw(null);
  $effect(() => { void page.at; untrack(() => { editing = false; if (page.kind !== 'search') into = null; }); });
  $effect(() => { void phone.on; untrack(() => { if (view) view.open(); }); });
  let anyTile = store.get('tile') === 'on'; // "any song" was played from its button on home
  const fromTile = (yes) => { anyTile = yes; store.set('tile', yes ? 'on' : 'off'); };
  function playAny() {
    // The same tile stops it and goes on with the same song. Another one comes with its random button.
    if (anyOn) player.toggle(); else another();
  }
  const anyOn = $derived(!!player.song && player.shuffle === 'all');
  function another() {
    view.choose();
    const [s, p] = anySong();
    if (!s) return;
    if (player.song) past.push({ song: player.song, queue: player.queue, list: player.list, to: s });
    if (player.shuffle !== 'all') { random('all'); fromTile(true); }
    hop(s, p.songs, p);
  }
  // Leaving "any song" for a playlist or a song: it plays in order again.
  // The random knob has "all" too. Set there, it stays on until you change it there.
  const orderly = () => { if (player.shuffle === 'all' && anyTile) random(''); };
  // You chose this playlist or band, so that is what plays, in its order: random and the rabbit go off.
  const justThis = () => { if (player.similar) flip('similar'); if (player.shuffle) random(''); };
  const tapList = (p) => { if (!player.isOn(p)) justThis(); playList(p); };
  const playBand = (b) => { if (!player.isOn(b)) justThis(); play(songOf(b), b.songs, b); };
  const tapSong = (s, songs, p) => { if (s !== player.song) orderly(); if (songs) play(s, songs, p); else playSong(s); };
  // The random button of a playlist plays it, in any order. While it plays, it is a switch.
  function mixList(p) {
    const songs = p ? p.songs : all;
    if (player.isOn(p) && player.shuffle !== 'all') { random(player.shuffle ? '' : 'list'); player.say(player.shuffle ? 'Random is on.' : 'Random is off.'); if (!player.going) playHeard(); return; }
    random('list');
    const s = fresh(songs) || playable(songs)[0];
    if (s) play(s, songs, p);
  }
  // Off, this playlist, all playlists. It plays nothing by itself.
  const nextRandom = () => {
    random({ '': 'list', list: 'all', all: '' }[player.shuffle]); fromTile(false);
    player.say({ '': 'Random is off.', list: 'Random in this playlist.', all: 'Then it doesn\'t matter which way you go.' }[player.shuffle]);
  };
  // Nothing, this song, this playlist.
  const nextRepeat = () => {
    player.repeat = { '': 'one', one: 'list', list: '' }[player.repeat]; store.set('repeat', player.repeat || 'off');
    player.say({ '': 'Repeat is off.', one: 'This song repeats.', list: 'This playlist repeats.' }[player.repeat]);
  };
  const numbers = $derived.by(() => { const some = all.filter((s) => playsOf(s)?.p); return { plays: some.reduce((n, s) => n + playsOf(s).p, 0), songs: some.length, bands: new Set(some.map((s) => s.by)).size }; });
  // What you had on last, and the ones everybody wants.
  let recent = $state.raw((store.get('recent') || '').split(' ').filter(Boolean));
  $effect(() => {
    const p = player.list, any = player.shuffle === 'all';
    if (!p || any || player.kept || p.like || p.artist || p.mood) return;
    untrack(() => { recent = [p.n, ...recent.filter((n) => n !== p.n)].slice(0, 10); store.set('recent', recent.join(' ')); });
  });
  // Until you have a past here, it is filled with whatever.
  const mixed = (some) => some.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  // svelte-ignore state_referenced_locally
  const guesses = mixed([...volumes, ...mine]).slice(0, 14);
  const quick = $derived([...new Set([added, favorites, me.who === 'member' ? editorial : best, ...recent.map(find), ...guesses])].filter((p) => p && !p.gone && p.songs.length).slice(0, phone.on ? 6 : 10));
  const newList = () => { if (!wantList(newList)) return; const p = makeList('New Playlist'); go(p.n); setTimeout(() => { editing = true; }, 60); };
  // The songs that came with a playlist (Add) go with it, but not the ones with a star or a grade, or in another playlist.
  function dropList(p) {
    const some = [...p.songs]; throwAway(p); editing = false;
    const others = siteLists(), gone = admin ? some.filter((s) => s.came?.includes(p.n) && !loved(s) && !gradeOf(s) && !others.some((x) => x.ids.includes(s.id))) : [];
    leave(gone);
    tell({ text: gone.length ? `Deleted, with ${gone.length === 1 ? 'its song' : `${gone.length} songs`}: ${p.name}` : `${p.name} was deleted.`, back: () => { leave(gone, false); bringBack(p); go(p.n); } }, 8); go('library', true);
  }
  const addTo = (p) => { into = p; editing = false; query = ''; go('search'); head?.focus(); };
  // On a computer the search field is on every page. Typing in it opens the results.
  let query = $state(''), head = $state();
  const lookFor = (text) => { query = text; if (page.kind !== 'search') go('search'); else scrollTo(0, 0); };
  // What comes after this song, as far as it is known.
  const upNext = $derived.by(() => {
    if (player.shuffle) return null;
    const q = player.song ? player.queue : firstSongs;
    for (let i = (player.song ? player.place : q.indexOf(heard)) + 1; i < q.length; i++) if (player.flows(q[i])) return q[i];
    return null;
  });
  // A change to the playlist that plays counts for what comes next.
  $effect(() => { const p = player.list; if (p?.here) { const songs = p.songs; untrack(() => { if (songs.includes(player.song) || !player.song) player.queue = songs; }); } });
  let went = 0;
  const back = () => { if (went > 0) window.history.back(); else go(''); };
  const who = () => { if (account.token) sheet.open('me'); else ask(); };
  const iconOf = (p) => p.icon || (p.mood ? 'mood' : '');
  // Songs that sound like the one that plays, or that played last.
  const likeLast = () => { if (!player.song) { playAny(); return; } if (player.similar) { playHeard(); return; } if (!player.similar) flip('similar'); if (!player.going) playHeard(); };
  const closeBig = () => (went > 0 ? window.history.back() : view.leave()); // the big player of the phone
  const tabOf = $derived({ home: '', search: 'search', art: 'art', records: 'records', about: 'about', account: 'account' }[page.kind] ?? 'library');
  // A swipe over the names flips the records too, because the video covers them on a phone.
  let down = null;
  const swipe = {
    ontouchstart: (e) => { down = e.touches[0]; },
    ontouchend: (e) => { const t = e.changedTouches[0], x = t.clientX - down?.clientX, y = t.clientY - down?.clientY; if (Math.abs(x) > 45 && Math.abs(x) > 2 * Math.abs(y)) look(centre + (x < 0 ? 1 : -1)); },
  };
</script>

<svelte:window onkeydown={keys} ontravel={() => { went++; }} />

<div id="sky" class={[page.kind, { art, phone: phone.on }]} data-mood={colors.auto && player.song ? undefined : list?.mood}>
  <Sky mood={colors.auto && player.song ? undefined : list?.mood ?? (player.song && !player.kept && (!phone.on || ['home', 'records'].includes(page.kind)) ? player.list?.mood : undefined)} />
  {#if player.similar && !art}<Rabbit going={player.going} />{/if}
  {#if phone.on}
    {#if !records}<PHead back={['home', 'search', 'library', 'art'].includes(page.kind) ? null : back} {who} say={(what) => player.say(what)} />{/if}
  {:else}<Head bind:this={head} at={page.kind === 'home' ? '' : page.kind === 'library' || page.at === 'all' ? 'library' : ['art', 'records', 'search', 'book'].includes(page.kind) ? page.kind : page.at} query={page.kind === 'search' ? query : ''} find={lookFor} {who} leave={() => view.leave()} say={(what) => player.say(what)} />{/if}
  <!-- Always here, because the video lives in it. Only the records page shows the records. -->
  <div id="stage" class={{ away: !records || phone.on }}><Crate bind:this={crate} songs={records && !phone.on ? line : []} {player} {place} bind:centre {settled} {tapped} /></div>
  <View bind:this={view} bind:page {read} {player}>
    {#snippet library({ at })}{#if !phone.on}<Library tab={at} lists={[...own, ...moods, ...mine]} icon={iconOf} {every} {volumes} {player} playList={tapList} make={newList} tofind={unfound.songs.length} {keep} />{:else}<PLibrary tab={at} lists={[...own, ...moods, ...mine]} icon={iconOf} {every} {volumes} {player} playList={tapList} make={newList} count={every.reduce((n, a) => n + a.songs.length, 0)} tofind={unfound.songs.length} />{/if}{/snippet}
    {#snippet search()}<PSearch query={phone.on ? undefined : query} {all} lists={[...own, ...moods, ...mine, ...volumes]} {artists} {every} {player} pick={tapSong} playList={tapList} {playAny} {another} {anyOn} rate={openRate} {into} done={back} similar={likeLast} icon={iconOf} />{/snippet}
    {#snippet home()}{#if phone.on}<PHome {player} song={heard} from={player.list} play={playHeard} count={playable(all).length} {quick} icon={iconOf} {moods} mine={me.who === 'admin' ? mine.filter((p) => !p.mix) : ownLists()} site={me.who === 'admin' ? mine.filter((p) => p.mix) : siteLists()} {volumes} {artists} {every} {playAny} {another} {anyOn} playList={tapList} {yolo} {keep} />{:else}<Home song={heard} from={player.song ? player.list : firstList} next={upNext} {player} count={playable(all).length} {quick} fresh={!recent.length} icon={iconOf} {moods} mine={me.who === 'admin' ? mine.filter((p) => !p.mix) : ownLists()} site={me.who === 'admin' ? mine.filter((p) => p.mix) : siteLists()} {volumes} {artists} {every} tofind={unfound.songs.length} play={playHeard} {turn} flip={press} nope={() => nope()} rate={openRate} {playAny} {another} {anyOn} playList={tapList} {yolo} {keep} />{/if}{/snippet}
    {#snippet list({ list }, aim)}{#if phone.on || editing}<PList {list} songs={playable(list ? list.songs : all)} {player} play={() => tapList(list)} playSong={(s) => tapSong(s, list ? list.songs : all, list)} random={() => mixList(list)} rate={openRate} {aim} empty={list?.empty || ''} add={() => addTo(list)} remove={() => dropList(list)} bind:editing />{:else}<List {list} songs={playable(list ? list.songs : all)} {player} play={() => tapList(list)} playSong={(s) => tapSong(s, list ? list.songs : all, list)} random={() => mixList(list)} rate={openRate} {keep} {aim} empty={list?.empty || ''} edit={() => { editing = true; scrollTo(0, 0); }} add={() => addTo(list)} make={newList} />{/if}{/snippet}
    {#snippet song({ song })}<Song split={(admin || !SERVER) && cuttable(song) ? () => splitter.open(cuttable(song)) : null} {song} {player} {all} homes={listsOf(song)} play={() => tapSong(song)} playSong={(s) => tapSong(s)} similar={() => { const p = homesOf(song)[0] || null; leap(song, p ? p.songs : all, p); }} nope={() => nope(song)} remove={admin || !SERVER ? () => sheet.open('gone', song) : null} rate={openRate} {keep} />{/snippet}
    {#snippet band({ list: band })}
      {@const left = playable(band.songs)}{@const shown = left.length && left.length < band.songs.length ? { ...band, songs: left } : band}
      {#if phone.on}
        <PList list={shown} songs={shown.songs} {player} play={() => playBand(band)} playSong={(s) => tapSong(s, band.songs, band)} random={() => mixList(band)} rate={openRate} similar={() => leap(songOf(band), band.songs, band)} isSimilar={player.similar}
          about={[aboutBand(band.songs[0].by), `${shown.songs.length} ${shown.songs.length === 1 ? 'song' : 'songs'}`].filter(Boolean).join('. ')}>
          {#snippet links()}<div class="body links"><Story title="Me and {shown.name}" about={ofBand(shown)} /><Links sources={sourcesOfBand(shown)} more={moreOfBand(shown)} add={admin || !SERVER ? () => addLink.open(band) : null} /><h3>Songs</h3></div>{/snippet}
          {#snippet more()}<Works part="around" band={shown} {artists} {all} {player} pick={(s) => play(s, band.songs, band)} {playList} rate={openRate} {homesOf} lists={listsOf(...shown.songs)} />{/snippet}
        </PList>
      {:else}
      <Band {player} on={player.list === band} random={() => mixList(band)} band={shown} playing={player.going && band.songs.includes(player.song)} similar={player.similar} play={() => playBand(band)} rabbit={() => leap(songOf(band), band.songs, band)} {keep} />
      <Works addLink={admin || !SERVER ? () => addLink.open(band) : null} band={shown} {artists} {all} {player} pick={(s) => tapSong(s, band.songs, band)} playList={tapList} rate={openRate} {homesOf} lists={listsOf(...shown.songs)} />
      {/if}
    {/snippet}
    {#snippet tofind()}<Top name="Songs to Find" {keep}>{#snippet sub()}{missing.length} songs{/snippet}</Top><Missing songs={missing} {admin} />{/snippet}
    {#snippet account()}<Account {player} {playFrom} playList={tapList} rate={openRate} icon={iconOf} latest={heardAll.slice(0, 5)} lists={own.filter((p) => p !== editorial && p.songs.length)} bands={[...artists.values()].filter((a) => follows(a.songs[0].by))}
      numbers={[[numbers.plays, 'plays', 'history'], [numbers.songs, 'songs', 'most-played'], [numbers.bands, 'bands', 'bands'], [favorites.songs.length, 'favorites', 'favorites']]} />{/snippet}
    {#snippet person({ name })}<Person {name} {notes} icon={iconOf} {player} playList={tapList} playSong={tapSong} rate={openRate} />{/snippet}
    {#snippet history()}<History list={diary} plays={heardAll} total={listenCount()} {player} play={() => tapList(diary)} {playFrom} random={() => mixList(diary)} rate={openRate} />{/snippet}
    {#snippet add()}<Add all={[...everySong.values()]} ask={askDatabase} playAt={playAt1} split={(...x) => splitter.open(...x)} done={(to) => location.assign(linkTo(to))} />{/snippet}
    {#snippet about()}<About count={playable(all).length} tofind={unfound.songs.length} />{/snippet}
    {#snippet book({ letter })}{#if letter}<Book bands={every} {missing} phone={phone.on} {letter} />{:else}<BookIntro bands={every} {missing} phone={phone.on} />{/if}{/snippet}
    {#snippet wait()}<Top name="Loading" />{/snippet}
    {#snippet art()}<Art />{/snippet}
    {#snippet records()}{#if phone.on}<PFull song={heard} {player} play={playHeard} {turn} random={nextRandom} repeat={nextRepeat} flip={press} nope={() => nope()} sheet={(kind, s) => sheet.open(kind, s)} close={closeBig} />{:else}
      <div id="front" class={{ other: front !== heard }} {...swipe}><a class="t" href={songLink(front)}>{front.title}</a><a class="b" href={bandLink(front)}>{front.name}</a>
        <div class="from"><p>{#if player.song}From {#if player.list}<a href={player.list.n}>{player.list.name}</a>{:else}<a href="all">All Songs</a>{/if}{:else if firstList}<a href={firstList.n}>{firstList.name}</a>{/if}</p>
        <Watch song={front} {player} play={() => tapped(centre)} /></div></div>
    {/if}{/snippet}
  </View>
  {#if phone.on}
    <PFoot big={records} song={heard} {player} play={playHeard} {turn} at={tabOf} open={() => { go('records'); }} leave={closeBig} />
    <Note {sent} {undo} text={player.note} />
  {:else}<Bar song={heard} {player} {turn} play={playHeard} flip={press} random={nextRandom} repeat={nextRepeat} rate={openRate} {yolo} nope={() => nope()} {sent} {undo} open={records} leave={() => view.leave()} />{/if}
</div>

<PSheet bind:this={sheet} {all} {player} flip={press} similar={soundLike} {nope} remove={admin || !SERVER ? notShoegaze : null} playNext={(s) => play(s, player.queue, player.list)} />
<Join say={(what) => player.say(what)} />
<AddLink bind:this={addLink} />
<Split bind:this={splitter} {player} {playAt} save={saveSplit} />
