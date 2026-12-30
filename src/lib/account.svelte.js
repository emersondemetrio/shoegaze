// Signing in, and saving. The database is PocketBase on my own server (db/). Signed out, everything stays in the browser.
// The sign in is kept in this browser for 90 days, and every visit starts that over.
import { store } from './store.js';
import { SERVER, wall, setWall, loadWall } from './wall.svelte.js';
import { myPlays, setOthers, onplay } from './plays.svelte.js';

let kept = {};
try { kept = JSON.parse(store.get('account')) || {}; } catch { /* signed out */ }
const state = $state({ token: kept.token || '', email: kept.email || '', admin: !!kept.admin, late: false, at: '' });
export const account = state;
const keep = () => store.set('account', state.token ? JSON.stringify({ token: state.token, email: state.email, admin: state.admin }) : '');
function forget() { state.token = state.email = state.at = ''; state.admin = state.late = false; sent = {}; keep(); setOthers({}); }

function device() {
  let id = store.get('device');
  if (!id) { id = crypto.randomUUID(); store.set('device', id); }
  return id;
}
async function ask(path, body, more) {
  const token = state.token;
  const r = await fetch(`${SERVER}/api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token && { authorization: token }) }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(20000), ...more });
  const x = await r.json().catch(() => ({}));
  // Signed out from somewhere else, or after 90 days.
  if (r.status === 401 && token && token === state.token) forget();
  return { status: r.status, said: x.message, ...x };
}
const inside = ({ token, record }) => { state.token = token; state.email = record.email; state.admin = record.role === 'admin'; keep(); };
const problem = ({ status, said }, other) => (status === 429 ? 'too many tries. wait a minute' : status === 400 && !other ? 'wrong email or password' : (said || 'that did not work. try again').toLowerCase().replace(/\.$/, ''));
// Each of these gives '' when it worked, or what went wrong.
const tried = async (what) => { try { return await what(); } catch { return 'no connection. try again'; } };
export const signIn = (email, password) => tried(async () => {
  const x = await ask('collections/users/auth-with-password', { identity: email, password });
  if (x.status !== 200) return problem(x);
  inside(x); await Promise.all([loadWall(), send()]); save();
  return '';
});
export function signOut() { forget(); }
export const signOutEverywhere = () => tried(async () => { const x = await ask('shoegaze/signout'); if (x.status !== 200) return problem(x, true); forget(); return ''; });
export const newPassword = (old, password) => tried(async () => {
  const email = state.email, x = await ask('shoegaze/password', { old, password });
  return x.status === 200 ? signIn(email, password) : problem(x, true);
});
// Once, in the browser that owned the play counts before there were accounts.
export const canSetUp = () => !wall.ready && /^[0-9a-f]{48}$/.test(store.get('key') || '');
export const setUp = (email, password, dashboard) => tried(async () => {
  const x = await ask('shoegaze/setup', { key: store.get('key'), device: device(), email, password, dashboard, names: names(Object.keys({ ...myPlays(), ...JSON.parse(store.get('others') || '{}') })) });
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
  if (!SERVER || !state.token) return;
  const plays = Object.fromEntries(Object.entries(myPlays()).filter(([id, x]) => sent[id] !== JSON.stringify(x)));
  try {
    const { status, others } = await ask('shoegaze/plays', { device: device(), plays, names: names(Object.keys(plays)) }, leaving ? { keepalive: true } : {});
    if (status !== 200) return;
    for (const id in plays) sent[id] = JSON.stringify(plays[id]);
    setOthers(others); state.at = new Date().toISOString();
  } catch { /* it goes along with the next song */ }
}
// Stars, grades and the rest. `news` says what is not in the database yet, `done` lets go of what is.
let busy = false, again;
export async function save() {
  clearTimeout(again);
  if (!SERVER || !state.token || !state.admin || !news || busy) return;
  busy = true;
  try {
    for (;;) {
      const { songs, bands } = await news(), ids = Object.keys(songs);
      if (!ids.length && !Object.keys(bands).length) { done(); state.late = false; break; }
      const { status, said, ...now } = await ask('shoegaze/wall', { songs, bands, names: names(ids) });
      if (status === 401) break;
      if (status !== 200) throw new Error(said || status);
      setWall(now); done();
    }
  } catch (error) { console.error(error); state.late = true; again = setTimeout(save, 30000); }
  busy = false;
}
export function startAccount(what) {
  ({ names, all, news, done } = what);
  if (!SERVER || !state.token) return;
  ask('collections/users/auth-refresh').then((x) => { if (x.status === 200) inside(x); }).catch(() => { /* offline */ });
  send(); save();
}
onplay(() => { clearTimeout(timer); timer = setTimeout(send, 5000); });
addEventListener('visibilitychange', () => {
  if (!state.token) return;
  if (document.visibilityState === 'hidden') { if (Object.entries(myPlays()).some(([id, x]) => sent[id] !== JSON.stringify(x))) send(true); }
  else if (Date.now() - new Date(state.at || 0) > 60000) { send(); loadWall().then(save); }
});
