// The colors of a song: one of the looks of the photo page. The one chosen for the song, then the one chosen for its band, then the colors of its real cover (four, not a name), then the one that comes with the band's name.
// Auto dresses the site in them, and its cover is painted in them.
import { store } from './store.js';
import { NAMES, lookOf } from './skies.js';
import { need } from './join.svelte.js';

let kept = {};
try { kept = JSON.parse(store.get('looks')) || {}; } catch { /* start clean */ }
const chosen = $state({ songs: kept.songs || {}, bands: kept.bands || {} });
const known = (name) => NAMES.includes(name) && name;

export const bandLook = (song) => known(chosen.bands[song.by]) || song.bandCover || lookOf(song.artist);
export const songLook = (song) => known(chosen.songs[song.id]) || known(chosen.bands[song.by]) || song.cover || bandLook(song);
export const picked = (song, all) => !!(all ? chosen.bands[song.by] : chosen.songs[song.id]);
// all: for every song of the band, also the ones that had their own. No name: back to how it was.
export function pickLook(song, name, all, songs = []) {
  if (!need('colors', () => pickLook(song, name, all, songs))) return;
  if (all) { if (name) chosen.bands[song.by] = name; else delete chosen.bands[song.by]; for (const s of songs) delete chosen.songs[s.id]; }
  else if (name) chosen.songs[song.id] = name;
  else delete chosen.songs[song.id];
  store.set('looks', JSON.stringify(chosen));
}
