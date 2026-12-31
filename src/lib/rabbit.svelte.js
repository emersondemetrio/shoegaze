// Follow the rabbit: from one song, a chain of songs that sound like it.
// sound.json holds 24 numbers per song, measured from a short preview (tools/sound.js). Close numbers, close sound.
const LINKS = 40;
let sounds = null, bands = null, loading = null;
export const rabbit = $state({ ready: false, failed: false });
export function wake() {
  return loading ||= fetch('data/sound.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('sound'); return r.json(); }).then((data) => {
    const read = (all) => new Map(Object.entries(all).map(([id, text]) => [id, Int8Array.from(atob(text), (c) => c.charCodeAt(0))]));
    sounds = read(data.songs); bands = read(data.bands);
    rabbit.ready = true; rabbit.failed = false;
  }).catch(() => { loading = null; rabbit.failed = true; });
}
const far = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s); };

// Not every song could be measured. For one that was not, another song by the band stands in, or else its neighbours
// on the compilation: somebody put them side by side. That is enough to start a chain, not to be a link in one.
function soundOf(song, lists) {
  const own = sounds.get(song.id) || bands.get(song.id) || sounds.get(song.whole) || bands.get(song.whole);
  if (own) return own;
  const near = lists.flatMap((p) => { const i = p.songs.indexOf(song); return i < 0 ? [] : p.songs.slice(Math.max(0, i - 5), i + 6); }).map((s) => sounds.get(s.id)).filter(Boolean);
  return near.length ? Float32Array.from(near[0], (_, k) => near.reduce((sum, v) => sum + v[k], 0) / near.length) : null;
}

// Each link is the closest song to the one before it, and it keeps an eye on where the chain began, or it would drift away.
// A band comes back after five other songs at the earliest. `fits` says which songs may be in it.
export function follow(start, all, lists, fits, before = []) {
  const first = sounds && soundOf(start, lists);
  if (!first) return null;
  const pool = all.filter((s) => s !== start && sounds.has(s.id) && fits(s)).map((song) => { const v = sounds.get(song.id); return { song, v, home: far(v, first) }; });
  const same = (s) => s.by + ' ' + s.title.toLowerCase(), used = new Set([start, ...before].map(same));
  const chain = [start];
  let here = first;
  while (chain.length < LINKS) {
    const bands = new Set(chain.slice(-5).map((s) => s.by));
    let best = null, least = Infinity;
    for (const x of pool) {
      if (x.home * 0.45 >= least || bands.has(x.song.by) || used.has(same(x.song))) continue;
      const d = far(x.v, here) * 0.55 + x.home * 0.45;
      if (d < least) { least = d; best = x; }
    }
    if (!best) break;
    chain.push(best.song); used.add(same(best.song)); here = best.v;
  }
  return chain.length > 1 ? chain : null;
}

// The bands that sound closest to one band. A band with a few songs here is measured better than one with a single song.
let middles = null;
export function alike(key, all, many = 6) {
  if (!middles) {
    const sums = new Map();
    for (const s of all) {
      const v = sounds.get(s.id);
      if (!v) continue;
      if (!sums.has(s.by)) sums.set(s.by, { n: 0, v: new Float32Array(v.length) });
      const m = sums.get(s.by); m.n++; v.forEach((x, i) => { m.v[i] += x; });
    }
    for (const m of sums.values()) m.v = m.v.map((x) => x / m.n);
    middles = sums;
  }
  const me = middles.get(key);
  if (!me) return [];
  return [...middles].filter(([k]) => k !== key).map(([k, m]) => [k, far(m.v, me.v) * (m.n > 1 ? 0.85 : 1)]).sort((a, b) => a[1] - b[1]).slice(0, many).map(([k]) => k);
}

// The songs that sound closest to one song.
export function closest(song, all, many) {
  const me = sounds.get(song.id) || bands.get(song.id) || sounds.get(song.whole) || bands.get(song.whole);
  if (!me) return [];
  return all.filter((s) => s !== song && s.by !== song.by && sounds.has(s.id)).map((s) => [s, far(sounds.get(s.id), me)]).sort((a, b) => a[1] - b[1]).slice(0, many).map(([s]) => s);
}
