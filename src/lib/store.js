// This browser's memory. It can be missing (private windows), so nothing depends on it.
export const store = {
  get(key) { try { return localStorage.getItem('shoegaze.' + key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem('shoegaze.' + key, value); } catch { /* full or off */ } },
};
