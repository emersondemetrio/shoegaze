// What Emerson said about songs and bands, from the database (db/). It lies on top of songs.json and bands.json.
import { store } from './store.js';

export const SERVER = import.meta.env.VITE_DB || '';
let last = {};
try { last = JSON.parse(store.get('wall')) || {}; } catch { /* nothing yet */ }
export const wall = $state({ songs: last.songs || {}, bands: last.bands || {}, ready: !!last.ready }); // ready: there is an admin
export function setWall({ songs, bands, ready }) {
  if (!songs || !bands) return;
  wall.songs = songs; wall.bands = bands; wall.ready = !!ready;
  store.set('wall', JSON.stringify({ songs, bands, ready }));
}
// Without an answer the copy of the last visit does it.
export async function loadWall() {
  if (!SERVER) return;
  try { const r = await fetch(SERVER + '/api/shoegaze/wall', { signal: AbortSignal.timeout(5000) }); if (r.ok) setWall(await r.json()); } catch { /* offline */ }
}
