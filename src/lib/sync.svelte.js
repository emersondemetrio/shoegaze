// Adds the plays of your other devices to this one. Only a browser with the key does this, everybody else keeps their own.
// The server is in server/, and only the copy of the site on my own server has one. Each device sends its totals, so a lost answer or a second try does no harm.
import { store } from './store.js';
import { myPlays, setOthers, onplay } from './plays.svelte.js';

export const SERVER = import.meta.env.VITE_PLAYS || '';
const state = $state({ key: store.get('key') || '', at: '', wrong: '' });
export const sync = state;
export const keyLink = () => `${location.origin}${location.pathname}#sync/${state.key}`;

function device() {
  let id = store.get('device');
  if (!id) { id = crypto.randomUUID(); store.set('device', id); }
  return id;
}
const ask = async (body, key, more) => {
  const r = await fetch(SERVER + '/api/plays', { method: 'POST', headers: { 'content-type': 'application/json', ...(key && { authorization: 'Bearer ' + key }) }, body: JSON.stringify(body), ...more });
  return { status: r.status, ...(await r.json().catch(() => ({}))) };
};
let sent = {}, timer; // sent: what the server has from this visit
export async function send(leaving) {
  clearTimeout(timer);
  if (!SERVER || !state.key) return false;
  const now = myPlays(), plays = Object.fromEntries(Object.entries(now).filter(([id, x]) => sent[id] !== JSON.stringify(x)));
  try {
    const { status, others } = await ask({ device: device(), plays }, state.key, { keepalive: !!leaving });
    if (status === 401) { state.wrong = 'wrong key'; return false; }
    if (status !== 200) throw new Error(status);
    for (const id in plays) sent[id] = JSON.stringify(plays[id]);
    setOthers(others); state.wrong = ''; state.at = new Date().toISOString();
    return true;
  } catch { state.wrong = 'no connection. it tries again with the next song'; return false; }
}
// The first browser that asks becomes the owner.
export async function claim() {
  try {
    const { status, key } = await ask({ claim: true });
    if (status === 409) { state.wrong = 'another device is already connected. open the link from there'; return; }
    if (!key) throw new Error(status);
    connect(key);
  } catch { state.wrong = 'no connection. try again'; }
}
export function connect(key) { state.key = key; sent = {}; store.set('key', key); return send(); }
export function leave() { state.key = state.at = state.wrong = ''; store.set('key', ''); setOthers({}); }

export function startSync() {
  if (!SERVER || !state.key) return;
  send();
}
onplay(() => { clearTimeout(timer); timer = setTimeout(send, 5000); });
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (Object.entries(myPlays()).some(([id, x]) => sent[id] !== JSON.stringify(x))) send(true); } else if (state.key && Date.now() - new Date(state.at || 0) > 60000) send(); });
