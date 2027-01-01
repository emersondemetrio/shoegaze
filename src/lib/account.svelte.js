// Signing in, and saving. The database is PocketBase on my own server (db/). Signed out, everything stays in the browser.
// The sign in is kept in this browser for 90 days, and every visit starts that over.
import { store } from './store.js';
import { SERVER, wall, setWall, setMine, setWho, loadWall } from './wall.svelte.js';
import { dropMarks } from './marks.svelte.js';
import { dropBands } from './bands.svelte.js';
import { dropLists } from './lists.svelte.js';
import { colors, onwear, wearQuietly } from './colors.svelte.js';
import { lights, onlights, lightsQuietly } from './lights.svelte.js';
import { waiting, setListens, forgetListens } from './listens.svelte.js';
import { myPlays, setOthers, onplay, dropPlays } from './plays.svelte.js';

let kept = {};
try { kept = JSON.parse(store.get('account')) || {}; } catch { /* signed out */ }
const state = $state({ token: kept.token || '', email: kept.email || '', admin: !!kept.admin, name: kept.name || '', stars: !!kept.stars, fixed: false, down: '', late: false, at: '' }); // name: of your page (/@name). fixed: it is for good. stars: your favorites are on it. down: 'own' or 'yes', taken down by you or by the admin
export const account = state;
const keep = () => store.set('account', state.token ? JSON.stringify({ token: state.token, email: state.email, admin: state.admin, name: state.name, stars: state.stars }) : '');
function forget() { state.token = state.email = state.name = state.at = ''; state.stars = state.fixed = false; state.down = ''; state.admin = state.late = false; sent = {}; keep(); setOthers({}); forgetListens(); setWho('guest'); }
// Nothing of the last person stays for the next one. What they played counts under this browser's old number.
function clean() { dropMarks(); dropBands(); dropLists(); dropPlays(); forgetListens(true); store.set('device', ''); store.set('owner', ''); sent = {}; }

function device() {
  let id = store.get('device');
  if (!id) { id = crypto.randomUUID(); store.set('device', id); }
  return id;
}
export async function ask(path, body, more) {
  const token = state.token;
  const r = await fetch(`${SERVER}/api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token && { authorization: token }) }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(20000), ...more });
  const x = await r.json().catch(() => ({}));
  // Signed out from somewhere else, or after 90 days.
  if (r.status === 401 && token && token === state.token) forget();
  return { status: r.status, said: x.message, ...x };
}
const page = (x) => { state.name = x.handle || ''; state.stars = x.stars === 'yes'; state.fixed = !state.admin && !!x.handle && x.named === 'yes'; state.down = x.hidden || ''; };
const inside = ({ token, record }) => {
  if (store.get('owner') && store.get('owner') !== record.id) clean();
  store.set('owner', record.id);
  state.token = token; state.email = record.email; state.admin = record.role === 'admin'; page(record); keep(); setWho(state.admin ? 'admin' : 'member');
  // The colors are the same on all your devices. A new account takes the ones that are on.
  if (record.colors) wearQuietly(record.colors); else if (record.colors === '') ask('shoegaze/colors', { name: colors.auto ? 'auto' : colors.name }).catch(() => {});
  if (record.sync) synced(record.sync === 'on');
  if (record.lights) lightsQuietly(record.lights === 'on'); else if (record.lights === '') ask('shoegaze/lights', { on: lights.on }).catch(() => {});
  if (record.video) screen?.watchQuietly(record.video === 'on'); else if (record.video === '' && screen) ask('shoegaze/video', { on: screen.watching }).catch(() => {});
};
// Sync Players (sync.svelte.js), on or off.
let synced = () => {};
export const onsync = (f) => { synced = f; };
// The same for the video in place of the cover.
let screen = null;
export function keepVideo(player) {
  screen = player;
  player.onwatch = (on) => { if (state.token) ask('shoegaze/video', { on }).catch(() => { /* it stays in this browser */ }); };
}
onwear((name) => { if (state.token) ask('shoegaze/colors', { name }).catch(() => { /* it stays in this browser */ }); });
onlights((on) => { if (state.token) ask('shoegaze/lights', { on }).catch(() => { /* it stays in this browser */ }); });
// What somebody said before. The admin's is on the wall.
async function loadMine() {
  if (state.admin) return loadWall();
  const x = await ask('shoegaze/mine', null, { method: 'GET', body: undefined });
  if (x.status === 200) setMine(x);
}
const problem = ({ status, said }, other) => (status === 429 ? 'Too many tries. Wait a minute.' : status === 400 && !other ? 'Wrong email or password.' : (said ? said.replace(/(^|\. )[a-z]/g, (x) => x.toUpperCase()).replace(/\.?$/, '.') : 'That did not work. Try again.'));
// Each of these gives '' when it worked, or what went wrong.
const tried = async (what) => { try { return await what(); } catch { return 'No connection. Try again.'; } };
export const signIn = (email, password) => tried(async () => {
  const x = await ask('collections/users/auth-with-password', { identity: email, password });
  if (x.status !== 200) return problem(x);
  inside(x); await Promise.all([loadMine(), send()]); save();
  return '';
});
export const signUp = (email, password) => tried(async () => {
  const x = await ask('shoegaze/join', { email, password });
  return x.status === 200 ? signIn(email, password) : problem(x, true);
});
// The name of your page, whether it is up, and whether your favorites are on it.
export const saveMe = (x) => tried(async () => {
  const y = await ask('shoegaze/me', x);
  if (y.status !== 200) return problem(y, true);
  page(y); keep();
  return '';
});
export async function signOut() {
  await save();
  const all = await send(), late = state.late;
  forget();
  if (all && !late) clean(); // otherwise it waits here for the same person
}
export const leaveSite = (password) => tried(async () => { const x = await ask('shoegaze/leave', { password }); if (x.status !== 200) return problem(x, true); forget(); clean(); return ''; });
export const signOutEverywhere = () => tried(async () => { const x = await ask('shoegaze/signout'); if (x.status !== 200) return problem(x, true); forget(); return ''; });
export const newPassword = (old, password) => tried(async () => {
  const email = state.email, x = await ask('shoegaze/password', { old, password });
  return x.status === 200 ? signIn(email, password) : problem(x, true);
});
// Once, in the browser that owned the play counts before there were accounts.
export const canSetUp = () => !wall.ready && /^[0-9a-f]{48}$/.test(store.get('key') || '');
export const setUp = (email, password) => tried(async () => {
  const x = await ask('shoegaze/setup', { key: store.get('key'), device: device(), email, password, names: names(Object.keys({ ...myPlays(), ...JSON.parse(store.get('others') || '{}') })) });
  if (x.status !== 200) return problem(x, true);
  const wrong = await signIn(email, password);
  if (wrong) return wrong;
  // What songs.json and bands.json already say goes along, so the database has all of it.
  const { songs, bands } = await all(), y = await ask('shoegaze/wall', { songs, bands, names: names(Object.keys(songs)) });
  if (y.status !== 200) return problem(y, true);
  setWall(y); store.set('key', ''); save();
  return '';
});

let names = () => ({}), all = null, news = null, done = null, sent = {}, timer; // sent: what the server has from this visit
export async function send(leaving) {
  clearTimeout(timer);
  if (!SERVER || !state.token) return false;
  const plays = Object.fromEntries(Object.entries(myPlays()).filter(([id, x]) => sent[id] !== JSON.stringify(x)));
  try {
    const { status, others } = await ask('shoegaze/plays', { device: device(), plays, names: names(Object.keys(plays)) }, leaving ? { keepalive: true } : {});
    if (status !== 200) return false;
    for (const id in plays) sent[id] = JSON.stringify(plays[id]);
    setOthers(others); state.at = new Date().toISOString();
    const some = waiting(), x = await ask('shoegaze/listens', { list: some, names: names(some.map(([id]) => id)) }, leaving ? { keepalive: true } : {});
    if (x.status === 200) setListens(x, some);
    return true;
  } catch { return false; /* it goes along with the next song */ }
}
// Stars, grades and the rest. `news` says what is not in the database yet, `done` lets go of what is.
let busy = false, again;
export async function save() {
  clearTimeout(again);
  if (!SERVER || !state.token || !news || busy) return;
  busy = true;
  try {
    for (let before; ;) {
      const { songs, bands, lists } = await news(), ids = Object.keys(songs), asked = JSON.stringify([songs, bands, lists]);
      if (asked === before) throw new Error('the database did not take it');
      before = asked;
      if (!ids.length && !Object.keys(bands).length && !Object.keys(lists).length) { done(); state.late = false; break; }
      const { status, said, ...now } = await ask(state.admin ? 'shoegaze/wall' : 'shoegaze/mine', { songs, bands, lists, names: names(ids) });
      if (status === 401) break;
      if (status !== 200) throw new Error(said || status);
      if (state.admin) setWall(now); else setMine(now);
      done();
    }
  } catch (error) { console.error(error); state.late = true; again = setTimeout(save, 30000); }
  busy = false;
}
export function startAccount(what) {
  ({ names, all, news, done } = what);
  if (!SERVER || !state.token) return;
  ask('collections/users/auth-refresh').then((x) => { if (x.status === 200) inside(x); }).catch(() => { /* offline */ });
  send(); loadMine().then(save, save);
}
onplay(() => { clearTimeout(timer); timer = setTimeout(send, 5000); });
addEventListener('visibilitychange', () => {
  if (!state.token) return;
  if (document.visibilityState === 'hidden') { if (Object.entries(myPlays()).some(([id, x]) => sent[id] !== JSON.stringify(x))) send(true); }
  else if (Date.now() - new Date(state.at || 0) > 60000) { send(); loadMine().then(save, save); }
});
