// This browser's memory. It can be missing (private windows), so nothing depends on it.
export const store = {
  get(key) { try { return localStorage.getItem('shoegaze.' + key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem('shoegaze.' + key, value); } catch { /* full or off */ } },
};

// Videos that YouTube refused here. Tried again after a week.
const WEEK = 7 * 86400000;
export function refused() {
  try { return Object.fromEntries(Object.entries(JSON.parse(store.get('gone')) || {}).filter(([, t]) => Date.now() - t < WEEK)); } catch { return {}; }
}
export const refuse = (v) => store.set('gone', JSON.stringify({ ...refused(), [v]: Date.now() }));
export const forgive = (list) => store.set('gone', JSON.stringify(Object.fromEntries(Object.entries(refused()).filter(([v]) => !list.includes(v)))));
