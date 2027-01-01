// Other people's pages (/@name), as the database shows them: a name, the playlists they opened, and maybe their favorites (db/pb_hooks/people.js).
import { ask } from './account.svelte.js';
import { songsFrom, siteLists } from './lists.svelte.js';
import { SERVER } from './wall.svelte.js';

const people = $state({ all: {} }); // name: { name, admin, hidden, lists, stars }, or null for nobody. Not there: not asked yet
// Always the same object for the same playlist, so the player and the page know it again.
class Shared {
  videos = []; name = $state(''); ids = $state.raw([]); empty = 'No songs yet.';
  constructor(n, by, icon, was) { this.n = n; this.by = by; this.icon = icon; this.was = was; } // was: what its cover is painted from, the same as where it was made
  get songs() { return songsFrom(this.ids); }
}
const lists = new Map();
function one(n, by, name, ids, icon, was) {
  if (!lists.has(n)) lists.set(n, new Shared(n, by, icon, was));
  const list = lists.get(n); list.name = name; list.ids = ids;
  return list;
}
export const person = (name) => people.all[name];
export const listBy = (n) => { const [by, id] = n.slice(1).split('/'), who = people.all[by]; return who ? [who.stars, ...who.lists].find((l) => l && l.n === `@${by}/${id}`) : undefined; };
// Asks every time: it is what everybody sees right now. Gives false when there was no answer.
export async function meet(name) {
  if (!SERVER) { people.all[name] = null; return true; }
  try {
    const x = await ask('shoegaze/person', { name });
    if (x.status === 404) { people.all[name] = null; return true; }
    if (x.status !== 200) return false;
    const at = '@' + x.name + '/';
    people.all[name] = { name: x.name, admin: x.admin, hidden: !!x.hidden, lists: (x.admin ? siteLists().filter((l) => l.open).map((l) => ({ id: l.n, name: l.name, songs: l.ids, was: l.was })) : x.lists).map((l) => one(at + l.id, x.name, l.name, l.songs, undefined, l.was || l.id)), stars: x.stars && one(at + 'favorites', x.name, 'Favorites', x.stars, 'starred') };
    return true;
  } catch { return false; }
}
export async function hide(name, hidden) { const x = await ask('shoegaze/hide', { name, hidden }); if (x.status === 200) await meet(name); return x.status === 200; }
