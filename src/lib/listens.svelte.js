// Every single play, with its moment. A play is 30 seconds heard, the same as in plays.svelte.js.
// Signed in, they are in the database, and only what is not there yet waits here. Signed out, all of them stay in this browser.
import { store } from './store.js';

const read = (key, other) => { try { return JSON.parse(store.get(key)) ?? other; } catch { return other; } };
const KEEP = 3000;
// Before this only the last play of each song was kept, so those are the start of it.
if (!store.get('listens') && !read('account', {}).token) {
  const start = Object.entries(read('plays', {})).filter(([, x]) => x.p && x.l).map(([id, x]) => [id, x.l]);
  if (start.length) store.set('listens', JSON.stringify(start.slice(0, KEEP)));
}
let here = $state.raw(read('listens', []));   // [[song, when], ...] not in the database
let there = $state.raw(read('listened', { list: [], total: 0 })); // what the database said last

export const waiting = () => read('listens', []);
export function addListen(id) { here = [...waiting(), [id, new Date().toISOString()]].slice(-KEEP); store.set('listens', JSON.stringify(here)); }
// The database has these now.
export function setListens({ list, total }, sent = []) {
  if (!Array.isArray(list)) return;
  const gone = new Set(sent.map(String));
  here = waiting().filter((x) => !gone.has(String(x))); store.set('listens', JSON.stringify(here));
  there = { list, total }; store.set('listened', JSON.stringify({ list: list.slice(0, 500), total }));
}
export function forgetListens(all) { there = { list: [], total: 0 }; store.set('listened', ''); if (all) { here = []; store.set('listens', '[]'); } }
// The latest one first.
export const listens = () => [...here, ...there.list].sort((a, b) => (a[1] < b[1] ? 1 : -1));
export const listenCount = () => here.length + there.total;
