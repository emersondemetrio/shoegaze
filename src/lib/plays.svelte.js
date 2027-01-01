// How often you play a song, and how often you hear it from start to finish. Saved in this browser.
// account.svelte.js adds what your other devices counted.
//   s  started:  5 seconds heard          p  played: 30 seconds heard, or half of a short song
//   f  finished: at least 80% heard, up to the end          l  the last time
// Only seconds that really played count. A jump in the song does not.
import { untrack } from 'svelte';
import { store } from './store.js';
import { addListen } from './listens.svelte.js';

const read = (key) => { try { return JSON.parse(store.get(key)) || {}; } catch { return {}; } };
const plays = $state(read('plays'));   // from this browser
let others = $state.raw(read('others')); // from your other devices, added up
export const myPlays = () => read('plays');
export const setOthers = (x) => { others = x; store.set('others', JSON.stringify(x)); };
// Somebody else is here now. What was counted is in the database.
export function dropPlays() { for (const id of Object.keys(plays)) delete plays[id]; store.set('plays', '{}'); setOthers({}); }
let tell = () => {};
export const onplay = (f) => { tell = f; };
export function playsOf(song) {
  const x = plays[song.id], y = others[song.id];
  if (!x || !y) return x || y;
  return { s: (x.s || 0) + y.s, p: (x.p || 0) + y.p, f: (x.f || 0) + y.f, l: x.l > y.l ? x.l : y.l };
}
export const said = (song) => { const x = playsOf(song); return x?.p ? `${x.p} played, ${x.f || 0} finished` : ''; };
// Finished counts first, then played, then the latest.
export const mostPlayed = (songs) => songs.map((s) => [s, playsOf(s)]).filter(([, x]) => x?.p).sort(([, x], [, y]) => (y.f || 0) - (x.f || 0) || y.p - x.p || y.l.localeCompare(x.l)).map(([s]) => s);
// Started three times or more, and never heard to the end.
export const neverFinished = (songs) => songs.map((s) => [s, playsOf(s)]).filter(([, x]) => x?.s > 2 && !x.f).sort(([, x], [, y]) => y.s - x.s || y.l.localeCompare(x.l)).map(([s]) => s);
export const starts = (song) => `${playsOf(song)?.s || 0} started, 0 finished`;

function add(id, what) {
  // Another tab may have counted too, so the saved numbers are the ones to go on from.
  const all = read('plays');
  all[id] = { ...all[id], [what]: (all[id]?.[what] || 0) + 1, l: new Date().toISOString() };
  store.set('plays', JSON.stringify(all));
  plays[id] = all[id];
  tell();
}

// Listens to the player. Call it once, while a component starts.
export function countPlays(player) {
  // What is heard now. It is saved, so a refresh in the middle of a song does not start the count over.
  let now = read('hearing'), at = null, clock = 0;
  $effect(() => {
    const { song, time, length, status, kept, away } = player;
    untrack(() => {
      if (!song || kept || away) { at = null; return; } // away: the device with the sound counts it
      if (now.id !== song.id) { now = { id: song.id, heard: 0 }; at = null; }
      const t = Date.now(), step = at === null ? 0 : time - at, real = (t - clock) / 1000;
      if (now.f && time < 5) now = { id: song.id, heard: 0 }; // the same song again
      at = time; clock = t;
      if (status !== 'playing' || !length || step <= 0 || step > real + 1.5) return;
      now.heard += step;
      for (const [what, yes] of [['s', now.heard >= 5], ['p', now.heard >= Math.min(30, length / 2)], ['f', now.heard >= length * 0.8 && time >= length - 10]]) {
        if (yes && !now[what]) { now[what] = true; add(song.id, what); if (what === 'p') addListen(song.id); }
      }
      store.set('hearing', JSON.stringify(now));
    });
  });
}
