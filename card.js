// The picture of a link preview: the sky, a record in its sleeve, and a big name on it. It runs in its own thread, so nobody waits for it.
import { parentPort } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';
import { jpeg } from './jpeg.js';
import { beside } from './beside.js';
const { dusk, paint, seed } = await import(beside('skies.js'));

const W = 1200, H = 630;
const file = inflateSync(readFileSync(join(import.meta.dirname, 'letters.bin'))), split = 4 + file.readUInt32LE(0);
const { size: SIZE, letters } = JSON.parse(file.subarray(4, split)), dots = file.subarray(split);
export const readable = (text) => [...text].every((c) => letters[c]);

// The site paints on a canvas. This is just enough of one.
function painted(w, h, work) {
  let data;
  work({ width: w, height: h, getContext: () => ({ createImageData: (a, b) => ({ data: new Uint8ClampedArray(a * b * 4) }), putImageData: (im) => { data = im.data; } }) });
  // Any point in between, softly.
  return (x, y, out) => {
    x = Math.max(0, Math.min(w - 1.001, x)); y = Math.max(0, Math.min(h - 1.001, y));
    const i = x | 0, j = y | 0, u = x - i, v = y - j, a = (j * w + i) * 4, b = a + w * 4;
    for (let e = 0; e < 3; e++) out[e] = (data[a + e] * (1 - u) + data[a + 4 + e] * u) * (1 - v) + (data[b + e] * (1 - u) + data[b + 4 + e] * u) * v;
  };
}
const TIGHT = -0.05;
const wide = (text, size) => [...text].reduce((n, c) => n + letters[c][5] / SIZE * size + size * TIGHT, 0);
// The biggest size at which it fits, on three lines at most.
function lines(text, width, big, small, most) {
  const words = text.split(/ +/);
  for (let size = big; ; size -= 4) {
    const out = ['']; let fits = true;
    for (const word of words) {
      const longer = out.at(-1) ? `${out.at(-1)} ${word}` : word;
      if (wide(longer, size) <= width) out[out.length - 1] = longer; else { out.push(word); if (!out[0]) out.shift(); }
      if (wide(word, size) > width) fits = false;
    }
    if (fits && out.length <= most) return [size, out];
    if (size > small) continue;
    // Too long for any size: cut it.
    const cut = out.slice(0, most).map((l) => { while (wide(l, size) > width) l = l.slice(0, -1); return l; });
    return [size, cut];
  }
}
function write(mask, text, size, x, base) {
  const k = size / SIZE;
  for (const c of text) {
    const [at, w, h, left, top, step] = letters[c];
    const x0 = x + left * k, y0 = base + top * k;
    // Every pixel is the mean of the dots under it.
    for (let j = Math.floor(y0); j < y0 + h * k; j++) for (let i = Math.floor(x0); i < x0 + w * k; i++) {
      if (i < 0 || j < 0 || i >= W || j >= H) continue;
      let sum = 0;
      for (let q = 0; q < 9; q++) { const u = Math.floor((i + (q % 3 + 0.5) / 3 - x0) / k), v = Math.floor((j + ((q / 3 | 0) + 0.5) / 3 - y0) / k); if (u >= 0 && v >= 0 && u < w && v < h) sum += dots[at + v * w + u]; }
      mask[j * W + i] = Math.max(mask[j * W + i], Math.min(1, sum / 9 / 240));
    }
    x += step * k + size * TIGHT;
  }
}
function blur(mask, r) {
  let from = mask;
  for (const [step, line, count, many] of [[1, W, H, W], [W, 1, W, H], [1, W, H, W], [W, 1, W, H]]) {
    const to = new Float32Array(W * H);
    for (let l = 0; l < count; l++) { let sum = 0; const o = l * line; for (let i = -r; i < many; i++) { if (i + r < many) sum += from[o + (i + r) * step]; if (i - r - 1 >= 0) sum -= from[o + (i - r - 1) * step]; if (i >= 0) to[o + i * step] = sum / (2 * r + 1); } }
    from = to;
  }
  return from;
}
const mix = (rgb, o, color, a) => { for (let e = 0; e < 3; e++) rgb[o + e] += (color[e] - rgb[o + e]) * a; };
const INK = [255, 241, 234], BLUE = [107, 129, 180], EMBER = [254, 84, 2], NIGHT = [43, 23, 32];

// The preview of a person: their picture on a record of their own, and the covers of the last songs they loved behind it. { name, sub, over (a small line above the name), person: [[paint, look], ...] }
const ring = (d, r, w) => Math.max(0, Math.min(1, r + w / 2 - d + 0.5)) * Math.max(0, Math.min(1, d - r + w / 2 + 0.5));
function portrait(rgb, text, { name, paint: from, person }) {
  const px = [0, 0, 0], S = 262, face = painted(240, 240, (cv) => paint(cv, from, false));
  const covers = person.slice(0, 4).map(([p, look]) => painted(150, 150, (cv) => paint(cv, p, false, look)));
  // Up to four sleeves, two by two, a little apart.
  const spots = [[628, 42], [904, 42], [628, 318], [904, 318]];
  covers.forEach((art, k) => { const [sx, sy] = spots[k]; for (let y = sy; y < sy + S; y++) for (let x = sx; x < sx + S; x++) { art((x - sx) / S * 149, (y - sy) / S * 149, px); rgb.set(px, (y * W + x) * 3); } });
  const cx = 897, cy = 311, R = covers.length ? 168 : 232;
  for (let y = 0; y < H; y++) for (let x = 560; x < W; x++) {
    const o = (y * W + x) * 3, d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy), edge = Math.max(0, Math.min(1, R - d));
    if (d > R - 2 && d < R + 60) mix(rgb, o, [20, 8, 16], 0.62 * (1 - (d - R + 2) / 62) ** 2);
    if (edge) { face((x - cx + R) / (2 * R) * 239, (y - cy + R) / (2 * R) * 239, px); mix(rgb, o, px, edge); }
    const line = ring(d, R - 4, 8); if (line) mix(rgb, o, INK, line);
  }
  const first = [...name][0].toUpperCase();
  if (readable(first)) { const size = R * 1.05, [, , h, left, top] = letters[first], w = letters[first][1]; write(text, first, size, cx - (left + w / 2) * size / SIZE, cy - (top + h / 2) * size / SIZE); }
}

// { name, sub, on (what the sleeve says), paint (what the cover is made from), mood }
export function card({ name, sub, over, on, paint: from, look, mood, person }) {
  const rgb = new Float32Array(W * H * 3), px = [0, 0, 0], n = seed(from);
  const sky = painted(260, 170, (cv) => dusk(cv, mood, 4 * (n % 60) + 2, 0, 170, true));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { sky(x / W * 259, y / H * 169, px); rgb.set(px, (y * W + x) * 3); }
  const text = new Float32Array(W * H), S = 400, sx = 640, sy = 92;
  if (person) portrait(rgb, text, { name, paint: from, person });
  // The record looks out of its sleeve.
  else {
  const art = painted(200, 200, (cv) => paint(cv, from, false, look)), cx = sx + S * 0.86, cy = sy + S / 2, R = S * 0.47;
  art(100, 100, px); const label = [...px];
  for (let y = 0; y < H; y++) for (let x = 560; x < W; x++) {
    const o = (y * W + x) * 3, d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy), edge = Math.max(0, Math.min(1, R - d));
    const far = Math.hypot(Math.max(sx + 20 - x, x - sx - S + 20, 0), Math.max(sy + 40 - y, y - sy - S, 0)); if (far < 70) mix(rgb, o, [30, 12, 22], 0.6 * (1 - far / 70) ** 2);
    if (edge) { const t = d / R, shine = Math.max(0, Math.cos(2 * Math.atan2(y - cy, x - cx) - 1.1)) ** 14 * 0.17, g = t < 0.36 ? (t < 0.06 ? NIGHT : label) : [13, 16, 34].map((v) => v + (Math.floor(d) % 5 > 2 ? 14 : 0)); mix(rgb, o, g.map((v) => v + shine * 255), edge); }
    if (x >= sx && x < sx + S && y >= sy && y < sy + S) { art((x - sx) / S * 199, (y - sy) / S * 199, px); rgb.set(px, o); }
  }
  }
  if (on && readable(on)) { const [size, ls] = lines(on, S * 0.86, 46, 26, 3); ls.forEach((l, i) => write(text, l, size, sx + S * 0.07, sy + S * 0.07 + size * 0.85 + i * size)); }
  // A title in letters that the font doesn't have gives its place to the name of the band.
  const own = name.normalize('NFC'), say = readable(own) || !sub ? own : sub; if (say !== own) sub = '';
  if (readable(say)) {
    const [size, ls] = lines(say, 520, 132, 50, 3), under = sub && readable(sub) ? 34 : 0, tall = ls.length * size * 0.94 + (under ? 54 : 0), top = Math.max(60, 292 - tall / 2);
    ls.forEach((l, i) => write(text, l, size, 62, top + size * 0.78 + i * size * 0.94));
    if (over && readable(over)) write(text, over, 34, 66, top - 22);
    if (under) { const [s, [l]] = lines(sub, 540, under, 24, 1); write(text, l, s, 66, top + ls.length * size * 0.94 + 46); }
  }
  const soft = blur(text, 4), wideSoft = blur(text, 9);
  const at = (m, x, y) => (x < 0 || x >= W || y < 0 || y >= H ? 0 : m[y * W + x]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o = i * 3;
    mix(rgb, o, NIGHT, Math.min(1, at(wideSoft, x, y) * 0.5)); mix(rgb, o, EMBER, Math.min(1, at(soft, x - 7, y + 1) * 0.7)); mix(rgb, o, BLUE, Math.min(1, at(soft, x + 6, y - 1) * 0.95));
    if (text[i]) mix(rgb, o, INK, text[i]);
    const grain = (((Math.imul(i ^ 0x5bd1e995, 1540483477) >>> 13) & 255) / 255 - 0.5) * 9; rgb[o] += grain; rgb[o + 1] += grain; rgb[o + 2] += grain;
  }
  return jpeg(Uint8ClampedArray.from(rgb), W, H, 84);
}
parentPort?.on('message', ({ id, about }) => { let picture = null; try { picture = card(about); } catch (error) { console.error('no picture', error); } parentPort.postMessage({ id, picture }); });
