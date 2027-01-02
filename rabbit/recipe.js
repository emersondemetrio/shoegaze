// Turns the 87 numbers of a song (tools/sound.js) into the 24 that the site compares. The recipe is made from the songs themselves and is kept, so a new song gets numbers that fit the old ones.
// Two ways are tried, and the one that puts songs of the same band closer together wins. It is tested on bands that it did not learn from.
//   plain: what differs most between all songs. bands: what differs between bands, and not inside of one.
export const SIZE = 24;
const mean = (rows) => { const m = new Float64Array(rows[0].length); for (const r of rows) for (let i = 0; i < m.length; i++) m[i] += r[i] / rows.length; return m; };
function spread(rows) { // the covariance of rows that are around 0
  const n = rows[0].length, c = Array.from({ length: n }, () => new Float64Array(n));
  for (const r of rows) for (let i = 0; i < n; i++) for (let j = i; j < n; j++) c[i][j] += r[i] * r[j] / rows.length;
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) c[i][j] = c[j][i];
  return c;
}
// The main directions of a symmetric matrix, the biggest first: [[size, direction]] (Jacobi).
export function directions(matrix) {
  const n = matrix.length, a = matrix.map((r) => Float64Array.from(r)), v = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n); r[i] = 1; return r; });
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] ** 2;
    if (off < 1e-18) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-15) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  return a.map((_, i) => [a[i][i], v.map((r) => r[i])]).sort((x, y) => y[0] - x[0]);
}
const times = (row, axes) => axes.map((d) => { let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * row[i]; return s; });
const groups = (songs) => { const g = new Map(); for (const s of songs) { if (!g.has(s.by)) g.set(s.by, []); g.get(s.by).push(s); } return [...g.values()]; };

// songs: [{ by, v: the 87 numbers }]
function learn(songs, way) {
  const rows = songs.map((s) => s.v), middle = mean(rows), n = middle.length;
  const wide = middle.map((m, i) => Math.sqrt(rows.reduce((s, r) => s + (r[i] - m) ** 2, 0) / rows.length) || 1);
  const level = (v) => Float64Array.from(v, (x, i) => Math.max(-4, Math.min(4, (x - middle[i]) / wide[i])));
  const flat = songs.map((s) => ({ by: s.by, v: level(s.v) }));
  let axes;
  if (way === 'plain') axes = directions(spread(flat.map((s) => s.v))).slice(0, SIZE).map(([l, d]) => d.map((x) => x * Math.max(l, 1e-6) ** -0.25));
  else {
    const many = groups(flat).filter((g) => g.length > 1), inside = [], centres = [];
    for (const g of many) { const m = mean(g.map((s) => s.v)); centres.push(m); for (const s of g) inside.push(s.v.map((x, i) => x - m[i])); }
    if (many.length < SIZE * 2) return null;
    const c = spread(inside), t = spread(flat.map((s) => s.v)); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[i][j] = 0.7 * c[i][j] + 0.15 * t[i][j] + (i === j ? 0.15 : 0);
    const even = directions(c).map(([l, d]) => d.map((x) => x / Math.sqrt(Math.max(l, 1e-6)))); // after this, songs inside of a band differ the same in every direction
    const seen = centres.map((m) => times(m, even)), m = mean(seen), turn = directions(spread(seen.map((v) => v.map((x, i) => x - m[i])))).slice(0, SIZE);
    axes = turn.map(([, d]) => { const o = new Float64Array(n); d.forEach((w, k) => { for (let i = 0; i < n; i++) o[i] += w * even[k][i]; }); return Array.from(o); });
  }
  return { way, middle: Array.from(middle), wide: Array.from(wide), axes: axes.map((a) => Array.from(a)) };
}
export function use(recipe, v) { return times(v.map((x, i) => Math.max(-4, Math.min(4, (x - recipe.middle[i]) / recipe.wide[i]))), recipe.axes); }
const far = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return s; };
// How often another song of the band is in the closest 5% of everything. Luck is 0.05.
export function score(songs, recipe, tested) {
  const all = songs.map((s) => ({ by: s.by, v: use(recipe, s.v) })); let hits = 0, tries = 0;
  for (const me of all) { if (!tested.has(me.by)) continue; const ds = all.filter((x) => x !== me).map((x) => [far(x.v, me.v), x.by]).sort((a, b) => a[0] - b[0]); const edge = ds.length * 0.05; ds.forEach(([, by], i) => { if (by === me.by) { tries++; if (i < edge) hits++; } }); }
  return tries ? hits / tries : 0;
}
export function make(songs) {
  const bands = groups(songs).filter((g) => g.length > 1).map((g) => g[0].by), part = (k) => new Set(bands.filter((_, i) => i % 4 === k)), said = {};
  for (const way of ['plain', 'bands']) { const got = [0, 1, 2, 3].map((k) => { const test = part(k), r = learn(songs.filter((s) => !test.has(s.by)), way); return r ? score(songs, r, test) : 0; }); said[way] = got.reduce((a, b) => a + b, 0) / 4; }
  const recipe = learn(songs, said.bands > said.plain ? 'bands' : 'plain');
  const sizes = songs.flatMap((s) => use(recipe, s.v).map(Math.abs)).sort((a, b) => a - b);
  return { ...recipe, scale: 127 / (sizes[Math.floor(sizes.length * 0.998)] || 1), said, songs: songs.length };
}
export const pack = (recipe, v) => Buffer.from(Int8Array.from(use(recipe, v), (x) => Math.max(-127, Math.min(127, Math.round(x * recipe.scale)))).buffer).toString('base64');
