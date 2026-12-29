// How often you play a song, and how often you hear it from start to finish. Only in this browser, until there is a database.
//   s  started:  5 seconds heard          p  played: 30 seconds heard, or half of a short song
//   f  finished: at least 80% heard, up to the end          l  the last time
// Only seconds that really played count. A jump in the song does not.
import { untrack } from 'svelte';
import { store } from './store.js';

const read = (key) => { try { return JSON.parse(store.get(key)) || {}; } catch { return {}; } };
const plays = $state(read('plays'));
export const playsOf = (song) => plays[song.id];
export const said = (song) => { const x = plays[song.id]; return x?.p ? `${x.p} played, ${x.f || 0} finished` : ''; };
// Finished counts first, then played, then the latest.
export const mostPlayed = (songs) => songs.filter((s) => plays[s.id]?.p).sort((a, b) => { const x = plays[a.id], y = plays[b.id]; return (y.f || 0) - (x.f || 0) || y.p - x.p || y.l.localeCompare(x.l); });

function add(id, what) {
  // Another tab may have counted too, so the saved numbers are the ones to go on from.
  const all = read('plays');
  all[id] = { ...all[id], [what]: (all[id]?.[what] || 0) + 1, l: new Date().toISOString() };
  store.set('plays', JSON.stringify(all));
  plays[id] = all[id];
}

// Listens to the player. Call it once, while a component starts.
export function countPlays(player) {
  // What is heard now. It is saved, so a refresh in the middle of a song does not start the count over.
  let now = read('hearing'), at = null, clock = 0;
  $effect(() => {
    const { song, time, length, status, kept } = player;
    untrack(() => {
      if (!song || kept) { at = null; return; }
      if (now.id !== song.id) { now = { id: song.id, heard: 0 }; at = null; }
      const t = Date.now(), step = at === null ? 0 : time - at, real = (t - clock) / 1000;
      if (now.f && time < 5) now = { id: song.id, heard: 0 }; // the same song again
      at = time; clock = t;
      if (status !== 'playing' || !length || step <= 0 || step > real + 1.5) return;
      now.heard += step;
      for (const [what, yes] of [['s', now.heard >= 5], ['p', now.heard >= Math.min(30, length / 2)], ['f', now.heard >= length * 0.8 && time >= length - 10]]) {
        if (yes && !now[what]) { now[what] = true; add(song.id, what); }
      }
      store.set('hearing', JSON.stringify(now));
    });
  });
}
