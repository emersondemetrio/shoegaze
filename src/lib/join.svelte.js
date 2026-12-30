// Playing is for everybody. Stars, grades and playlists need an account, because they have to be kept somewhere.
//   if (!need('star', () => star(song))) return;
// A guest is asked to sign up, and what they wanted is done right after.
import { me } from './wall.svelte.js';

export const join = $state({ open: false, why: '' });
let then = null;
export function need(why, wanted) {
  if (me.who !== 'guest') return true;
  ask(why, wanted);
  return false;
}
export function ask(why = '', wanted = null) { join.why = why; then = wanted; join.open = true; }
export function joined() { const wanted = then; then = null; join.open = false; wanted?.(); }
export function never() { then = null; join.open = false; }
