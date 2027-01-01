// The playlists you make and change. Kept in this browser at once, and then in the database (account.svelte.js).
// The ones in mine.json are the start. What the admin changes about them is the site's, what a member makes is their own.
import { store } from './store.js';
import { wall, me, said } from './wall.svelte.js';
import { need } from './join.svelte.js';

let saved = {};
try { saved = JSON.parse(store.get('lists')) || {}; } catch { /* start clean */ }
const changed = $state(saved); // { id: { name, songs, gone, open, at } }, only what is new
const keep = () => store.set('lists', JSON.stringify(changed));

let first = new Map(), byId = new Map(), expand = (ids) => ids; // mine.json, every song that plays, and albums as their songs
export function startLists(catalog) { first = new Map(catalog.mine.map((p) => [p.n, p])); byId = catalog.byId; expand = catalog.expand; }

// Always the same object for the same playlist, so the player and the page know it again.
class Playlist {
  videos = [];
  constructor(n, site) { this.n = n; this.site = site; this.base = site ? first.get(n) : undefined; this.was = this.base?.was; this.mix = this.base?.mix; }
  get here() { return this.site === (me.who === 'admin'); } // the one who is here may change it
  #get(what) { return (this.here ? changed[this.n]?.[what] : undefined) ?? (this.site ? wall : me).lists[this.n]?.[what]; }
  get name() { return this.#get('name') ?? this.base?.name ?? ''; }
  get ids() { return expand(this.#get('songs') ?? this.base?.ids ?? []); } // also the songs that do not play now, so none is lost
  get songs() { return this.ids.map((id) => byId.get(id)).filter(Boolean); }
  get gone() { return !!this.#get('gone'); }
  // On the page of who made it (people.svelte.js). The site's are for everybody anyway, and the admin's own first ones start there.
  get open() { return this.#get('open') ?? (!!this.base && !this.mix && !this.base.imported); }
  get at() { return this.#get('at') ?? ''; }
  get made() { return !this.base; }
  get empty() { return 'No songs yet.'; }
}
const known = new Map();
const one = (n, site) => { const key = (site ? 's ' : 'm ') + n; if (!known.has(key)) known.set(key, new Playlist(n, site)); return known.get(key); };
const newest = (a, b) => b.at.localeCompare(a.at);
function all(site) {
  const ids = new Set([...Object.keys((site ? wall : me).lists), ...(site === (me.who === 'admin') ? Object.keys(changed) : [])]);
  return [...ids].filter((n) => !(site && first.has(n))).map((n) => one(n, site)).filter((p) => p.name && !p.gone).sort(newest);
}
// The site's playlists: the ones the admin made, and then the first ones.
export const siteLists = () => [...all(true), ...[...first.keys()].map((n) => one(n, true)).filter((p) => !p.gone)];
// What a member made. The admin's are the site's.
export const ownLists = () => (me.who === 'member' ? all(false) : []);
// The ones that whoever is here can put a song into.
export const openLists = () => (me.who === 'admin' ? siteLists() : ownLists());

function change(list, news) { changed[list.n] = { ...changed[list.n], ...news }; keep(); }
export function newName() {
  let n;
  do n = Math.random().toString(36).slice(2, 9); while (n.length < 7 || !/\d/.test(n) || first.has(n) || said('lists')[n] || changed[n]);
  return n;
}
export function makeList(name, songs = []) {
  const n = newName();
  changed[n] = { name: name.trim().slice(0, 100), songs: songs.map((s) => s.id), at: new Date().toISOString() }; keep();
  return one(n, me.who === 'admin');
}
export const holds = (list, song) => list.ids.includes(song.id);
export const putIn = (list, song) => { if (!holds(list, song)) change(list, { songs: [...list.ids, song.id] }); };
export const takeFrom = (list, song) => change(list, { songs: list.ids.filter((id) => id !== song.id) });
export const rename = (list, name) => { name = name.trim().slice(0, 100); if (name && name !== list.name) change(list, { name }); };
// A new order for the songs you see. The others stay where they are.
export function reorder(list, songs) {
  const seen = songs.map((s) => s.id), next = [...seen];
  change(list, { songs: list.ids.map((id) => (seen.includes(id) ? next.shift() : id)) });
}
export const setOpen = (list, open) => change(list, { open });
export const songsFrom = (ids) => expand(ids).map((id) => byId.get(id)).filter(Boolean);
export const throwAway = (list) => change(list, { gone: true });
export const bringBack = (list) => change(list, { gone: false });
export const wantList = (wanted) => need('add', wanted);

// What the database does not have yet.
export function unsavedLists() {
  const out = {};
  for (const [n, x] of Object.entries(changed)) {
    const was = said('lists')[n], base = me.who === 'admin' ? first.get(n) : undefined, news = {};
    if (!was && x.gone && !base) continue; // made and thrown away before it was saved
    const name = x.name ?? base?.name, songs = x.songs ?? base?.ids;
    if (!was) Object.assign(news, { name, songs: [...(songs || [])], ...(x.gone && { gone: true }), ...(x.open !== undefined && { open: x.open }) });
    else {
      if (x.name !== undefined && x.name !== was.name) news.name = x.name;
      // A deleted playlist comes without its songs, so they are not compared.
      if (x.songs !== undefined && !was.gone && String(x.songs) !== String(was.songs)) news.songs = [...x.songs];
      if (x.gone !== undefined && !!x.gone !== !!was.gone) news.gone = !!x.gone;
      if (x.open !== undefined && x.open !== was.open) news.open = !!x.open;
    }
    if (Object.keys(news).length) out[n] = news;
  }
  return out;
}
export function settleLists() {
  const open = unsavedLists();
  for (const n of Object.keys(changed)) if (!open[n]) delete changed[n];
  keep();
}
export function dropLists() { for (const n of Object.keys(changed)) delete changed[n]; keep(); }
