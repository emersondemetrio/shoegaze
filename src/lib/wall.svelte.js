// What the database says (db/).
//   wall  what Emerson said about songs, bands and playlists. Everybody sees it. It lies on top of songs.json, bands.json and mine.json.
//   me    who is here: 'guest', 'member' or 'admin', and what a member said. For the admin that is the wall itself.
// A copy of the site without a database has no accounts. Then whoever is here is the admin of their own browser.
import { store } from './store.js';

export const SERVER = import.meta.env.VITE_DB || '';
const read = (key) => { try { return JSON.parse(store.get(key)) || {}; } catch { return {}; } };
const last = read('wall'), kept = read('account'), mine = read('own');
export const wall = $state({ songs: last.songs || {}, bands: last.bands || {}, lists: last.lists || {}, added: last.added || [], stories: last.stories || {}, ready: !!last.ready }); // ready: there is an admin. added: songs from YouTube links (db/pb_hooks/add.js). stories: my stories with songs and bands (stories.svelte.js)
export const me = $state({ who: !SERVER || kept.admin ? 'admin' : kept.token ? 'member' : 'guest', songs: mine.songs || {}, bands: mine.bands || {}, lists: mine.lists || {} });
// What was said by whoever is here.
export const said = (kind) => (me.who === 'admin' ? wall : me)[kind];

const keepWall = () => store.set('wall', JSON.stringify(wall));
export function setStory(about, story) { if (story) wall.stories[about] = story; else delete wall.stories[about]; keepWall(); }
export function setWall({ songs, bands, lists, added, stories, ready }) {
  if (!songs || !bands) return;
  wall.songs = songs; wall.bands = bands; wall.lists = lists || {}; wall.added = added || []; wall.stories = stories || {}; wall.ready = !!ready;
  keepWall();
}
export function setMine({ songs, bands, lists }) {
  if (!songs || !bands) return;
  me.songs = songs; me.bands = bands; me.lists = lists || {};
  store.set('own', JSON.stringify({ songs, bands, lists: me.lists }));
}
export function setWho(who) {
  me.who = who;
  if (who === 'guest') { me.songs = me.bands = me.lists = {}; store.set('own', ''); }
}
// Without an answer the copy of the last visit does it.
export async function loadWall() {
  if (!SERVER) return;
  try { const r = await fetch(SERVER + '/api/shoegaze/wall', { signal: AbortSignal.timeout(5000) }); if (r.ok) setWall(await r.json()); } catch { /* offline */ }
}
