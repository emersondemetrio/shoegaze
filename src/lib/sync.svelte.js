// Sync Players: all your devices show the same song, and one of them, the host, makes the sound.
// Every device runs this same page, so one without the sound chooses the next song like always. It only says what it chose, and the host plays that.
//   the state   { host, by, song, list, queue, second, going, ... }, one for each account, kept by the database (db/pb_hooks/lib.js, playing)
//   a word      a device writes the whole state. PocketBase tells all the others at once
//   a beat      the host says where it is, every 20 seconds. One that is quiet for 70 is gone
// Between two words every device counts the seconds itself, in the clock of the server.
import { untrack } from 'svelte';
import { SERVER } from './wall.svelte.js';
import { account, ask, onsync } from './account.svelte.js';
import { store } from './store.js';

const ID = crypto.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10), BEAT = 20000, GONE = 70000, DEAF = 7000, DRIFT = 2.5, MOST = 300;
const KIND = !matchMedia('(pointer: coarse)').matches ? 'computer' : Math.min(screen.width, screen.height) <= 600 ? 'phone' : 'tablet';
export const sync = $state({ on: store.get('sync') !== 'off', can: false }); // can: the database knows about it
export let taking = false; // what changes now was not chosen here

// find(n): a list by its name. song(id). linked(): this page was opened at a moment of a song, and that one waits.
export function syncPlayers(player, { find, song: songOf, linked }) {
  let now = null, seen = 0, clock = 0, last = '', said = null, source = null, paused = Date.now(), busy = false, later = null, soon, deaf, retry; // now: the state, with `at` in this device's clock. said: what the host said last
  const mine = () => !!now && now.host === ID, alive = (x = now) => !!x?.host && Date.now() - x.at < GONE;
  const second = (x) => x.second + (x.going ? (Date.now() - x.at) / 1000 : 0);
  const listed = () => player.list?.n ?? 'all';
  const look = () => JSON.stringify([player.song?.id, listed(), player.going, player.shuffle, player.repeat, player.similar, player.dice]);

  /* ---------- out ---------- */
  function state(host) {
    const q = player.queue.map((s) => s.id), at = Math.max(0, Math.min(player.place - 50, q.length - MOST));
    return { by: ID, host, device: store.get('device') || '', kind: host === ID ? KIND : now.kind, song: player.song.id, list: listed(), queue: q.slice(at, at + MOST), second: player.time, length: player.length, going: player.going, shuffle: player.shuffle, repeat: player.repeat, similar: player.similar, dice: player.dice };
  }
  const ours = () => player.song && songOf(player.song.id) === player.song && player.where !== 'bandcamp'; // a song that is not saved yet is only here
  async function tell({ beat, bye } = {}) {
    clearTimeout(soon); busy = true; pressed = false;
    if (!sync.on || !sync.can || !account.token || !ours()) { free(); return; }
    const wish = !!player.away, x = { ...state(wish ? now.host : ID), ...(bye && { host: '', going: false }) };
    last = look(); now = { ...x, at: Date.now() }; if (!wish) said = now;
    clearTimeout(deaf);
    if (wish) deaf = setTimeout(nobody, DEAF);
    try {
      const r = await ask('shoegaze/playing', { state: x, ...((beat || bye) && { beat: true, rev: seen }) }, bye ? { keepalive: true } : {});
      if (r.status === 200) heard(r, true);
    } catch { /* offline: the next beat says it again */ }
    free();
  }
  // While a word from here is on its way, the others wait. An older one must not undo what was just pressed.
  function free() { busy = false; const r = later; later = null; if (r) heard(r); }
  // Several things change at once when a song starts.
  let pressed = false; // a beat that waits does not make a press out of itself, nor the other way around
  const tellSoon = (beat) => { if (!beat) pressed = true; clearTimeout(soon); soon = setTimeout(() => tell({ beat: !pressed }), 120); if (pressed) busy = true; };

  /* ---------- in ---------- */
  function heard(r, own) {
    if (r.now) clock = r.now - Date.now();
    if (busy && !own) { if (!later || (r.rev || 0) >= (later.rev || 0)) later = r; return; }
    if (r.off) { sync.on = false; store.set('sync', 'off'); stop(); return; }
    if (!r.rev || r.rev <= seen) return;
    seen = r.rev;
    if (own && !r.late) { if (now) now.at = Math.min(Date.now(), r.at - clock); return; }
    if (r.state && r.state.by !== ID) take({ ...r.state, at: Math.min(Date.now(), r.at - clock) });
  }
  function take(x) {
    const song = songOf(x.song), before = now;
    if (!song) return; // newer than this page
    now = x;
    if (x.by === x.host) clearTimeout(deaf); // the host answered
    taking = true; setTimeout(() => { taking = false; }, 60);
    const places = () => { const list = x.list === 'all' ? null : x.list.startsWith('like/') ? chain(x) : find(x.list) || null, queue = list?.songs.includes(song) ? list.songs : x.queue.map(songOf).filter(Boolean); if (player.list !== list || !player.queue.includes(song)) player.setQueue(queue.length ? queue : [song], list); };
    const modes = () => { player.shuffle = x.shuffle; player.repeat = x.repeat; player.similar = x.similar; player.dice = x.dice; store.set('shuffle', x.shuffle || 'off'); store.set('repeat', x.repeat || 'off'); store.set('similar', x.similar ? 'on' : 'off'); store.set('dice', x.dice ? 'on' : 'off'); };
    if (x.host === ID) {
      // Another device wants something, and the sound is here.
      modes(); places();
      if (player.song !== song) player.play(song, second(x)); else { if (Math.abs(second(x) - player.time) > DRIFT) player.seek(second(x)); if (player.going !== x.going) player.toggle(); }
      last = look(); setTimeout(() => tell({ beat: true }), 80);
    } else if (alive(x)) {
      modes(); places(); said = null;
      player.follow(song, { second: second(x), going: x.going, length: x.length, where: x.device && x.device === store.get('device') ? 'tab' : x.kind });
    } else if (player.away) player.alone();
    // Nobody plays. The last song waits here, unless something else does.
    else if (!before && !linked() && !player.going && Date.now() - x.at < 86400000) { modes(); places(); player.rest(song, x.length && x.second > x.length - 5 ? 0 : x.second, x.length); }
    last = look();
  }
  // A chain of similar songs is made on one device, so it comes along as it is.
  function chain(x) { const root = songOf(x.list.slice(5)); return player.list?.n === x.list ? player.list : root ? { n: x.list, name: `Like ${root.title}`, like: root, videos: [], songs: x.queue.map(songOf).filter(Boolean), came: null } : null; }
  // The host did not answer a wish. Its page sleeps, or is closed.
  function nobody() {
    if (!player.away) return;
    const going = player.going; player.alone();
    if (going) bring('The other device does not answer, so it plays here.');
  }
  function bring(why) { if (!player.song) return; player.take(); if (why) setTimeout(() => player.say(why), 50); tell(); }

  /* ---------- the line to the database ---------- */
  async function refresh() {
    try {
      const r = await ask('shoegaze/playing', null, { method: 'GET', body: undefined });
      if (r.status !== 200) { sync.can = false; return false; } // the database does not know it yet
      const sounds = player.going && !player.away;
      sync.can = true; if (!r.off && !sync.on) { sync.on = true; store.set('sync', 'on'); }
      if (sounds && !now) { seen = r.rev || 0; if (!r.off) tell(); } else heard(r);
      return !r.off;
    } catch { return false; }
  }
  function listen() {
    source?.close();
    source = new EventSource(`${SERVER}/api/realtime`);
    source.addEventListener('PB_CONNECT', async (e) => {
      const r = await ask('realtime', { clientId: JSON.parse(e.data).clientId, subscriptions: ['playing/*'] }).catch(() => ({}));
      if (r.status < 300) refresh(); // what was said in the meantime
    });
    source.addEventListener('playing/*', (e) => {
      const { action, record: x } = JSON.parse(e.data);
      if (action === 'delete') { seen = 0; refresh(); return; }
      heard({ rev: x.rev, at: x.at, state: x.state });
    });
    source.onerror = () => { if (source?.readyState === 2) { clearTimeout(retry); retry = setTimeout(start, 8000); } };
  }
  async function start() {
    clearTimeout(retry);
    if (!SERVER || !account.token) return;
    if (await refresh() && (!source || source.readyState === 2)) listen();
  }
  function stop() { clearTimeout(soon); clearTimeout(deaf); clearTimeout(retry); source?.close(); source = null; busy = pressed = false; later = null; if (player.away) player.alone(); now = said = null; seen = 0; }

  player.bring = () => bring();
  player.onseek = () => tellSoon();
  // Another tab of this browser took the sound. What it says comes from the database in a moment.
  player.ongave = () => { if (sync.can && sync.on && account.token) { said = null; if (mine()) now.host = ''; last = look(); } };
  apply = (on) => { if (on === sync.on) return; sync.on = on; store.set('sync', on ? 'on' : 'off'); if (on) { seen = 0; start(); } else stop(); };
  onsync(apply);

  $effect(() => { const who = account.token; untrack(() => { if (who) start(); else { stop(); sync.can = false; } }); });
  // Something was pressed here, or the song is over.
  $effect(() => {
    const sees = look();
    untrack(() => { if (sees === last || !sync.can) return; if (player.away || mine() || player.going) tellSoon(); else last = sees; });
  });
  $effect(() => { if (player.status === 'playing') untrack(() => { if (said && mine() && !player.away) tellSoon(true); }); }); // it had to load first
  setInterval(() => {
    if (!sync.can || !sync.on || !account.token || !now) return;
    if (player.away) { if (!alive()) player.alone(); return; }
    if (!mine() || !said || player.kept) return;
    const quiet = Date.now() - now.at, off = player.status === 'playing' && Math.abs(second(now) - player.time) > DRIFT;
    if (off || (quiet > BEAT && (player.going || Date.now() - paused < 600000))) tell({ beat: true });
    if (player.going) paused = Date.now();
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  addEventListener('pagehide', () => { if (said && mine() && !player.away) tell({ bye: true }); });
  addEventListener('pageshow', (e) => { if (e.persisted) { now = null; start(); } });
}

// The switch in the account. Off is off here at once. On waits for the database.
let apply = () => {};
export async function setSync(on) {
  if (!on) apply(false);
  const r = await ask('shoegaze/sync', { on }).catch(() => ({}));
  if (r.status === 200) apply(on); else if (!on) apply(true);
}
