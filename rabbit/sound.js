// Measures how a song sounds: 87 numbers from 15 seconds of audio. Runs in a browser, because it needs the browser's audio decoder.
// It was run by hand on short previews (Deezer first, then iTunes). No audio is kept, only the numbers.
//   const audio = await new OfflineAudioContext(2, 1, 22050).decodeAudioData(bytes); const numbers = measure(audio);
// mm, ms, md 1-19: tone colour (MFCC: mean, how much it varies, how fast it moves). cm, cs 0-5: tones against noise in six bands,
// so fuzz is low. cen, flat, roll, zc, low: brightness. rms: loudness. flux, pulse, tempo, fast: drums. wide: stereo.
// major, minor, tonal, key: harmony. steady, repeat: how much it stays on one thing. Shoegaze is repetition.
const N = 2048, H = 512, SR = 22050, M = 40;
const hann = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
const cosT = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), sinT = Float32Array.from({ length: N / 2 }, (_, i) => Math.sin(2 * Math.PI * i / N));
const rev = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 0; b < 11; b++) r = r << 1 | (i >> b & 1); return r; });
function fft(re, im) {
  for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let s = 2; s <= N; s <<= 1) {
    const h = s >> 1, st = N / s;
    for (let i = 0; i < N; i += s) for (let k = 0; k < h; k++) {
      const c = cosT[k * st], q = -sinT[k * st], a = i + k, b = a + h, x = re[b] * c - im[b] * q, y = re[b] * q + im[b] * c;
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
    }
  }
}
const mel = (f) => 2595 * Math.log10(1 + f / 700), imel = (m) => 700 * (10 ** (m / 2595) - 1);
const pts = Array.from({ length: M + 2 }, (_, i) => imel(mel(40) + (mel(10500) - mel(40)) * i / (M + 1)) * N / SR);
const bank = Array.from({ length: M }, (_, m) => {
  const o = [];
  for (let k = Math.ceil(pts[m]); k < pts[m + 2] && k < N / 2; k++) o.push([k, k < pts[m + 1] ? (k - pts[m]) / (pts[m + 1] - pts[m]) : (pts[m + 2] - k) / (pts[m + 2] - pts[m + 1])]);
  return o.length ? o : [[Math.round(pts[m + 1]), 1]];
});
const dct = Array.from({ length: 20 }, (_, c) => Array.from({ length: M }, (_, m) => Math.cos(Math.PI * c * (m + 0.5) / M)));
const pitch = Int8Array.from({ length: N / 2 }, (_, k) => { const f = k * SR / N; return f < 80 || f > 2500 ? -1 : ((Math.round(12 * Math.log2(f / 440)) + 69) % 12 + 12) % 12; });
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, std = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); }, median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const octaves = [[40, 200], [200, 400], [400, 800], [800, 1600], [1600, 3200], [3200, 8000]].map((r) => r.map((f) => Math.round(f * N / SR)));
const KEYS = [[6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]];
function match(a, b) {
  const p = mean(a), q = mean(b);
  let s = 0, u = 0, w = 0;
  a.forEach((v, i) => { s += (v - p) * (b[i] - q); u += (v - p) ** 2; w += (b[i] - q) ** 2; });
  return s / Math.sqrt(u * w + 1e-12);
}

export function measure(audio) {
  const L = audio.getChannelData(0), R = audio.numberOfChannels > 1 ? audio.getChannelData(1) : L, n = L.length, x = new Float32Array(n);
  let mid = 0, side = 0;
  for (let i = 0; i < n; i++) { x[i] = (L[i] + R[i]) / 2; mid += x[i] * x[i]; side += ((L[i] - R[i]) / 2) ** 2; }
  const T = Math.floor((n - N) / H);
  if (T < 200) throw new Error('too short');
  const mf = [], cen = [], flat = [], roll = [], rms = [], flux = [], zc = [], low = [], ch = [], con = octaves.map(() => []);
  const re = new Float32Array(N), im = new Float32Array(N), mag = new Float32Array(N / 2);
  let prev = null;
  for (let t = 0; t < T; t++) {
    let e = 0, z = 0, s = 0, lg = 0, lo = 0, ms = 0, mc = 0;
    for (let i = 0; i < N; i++) { const v = x[t * H + i]; re[i] = v * hann[i]; im[i] = 0; e += v * v; if (i && v * x[t * H + i - 1] < 0) z++; }
    fft(re, im);
    for (let k = 1; k < N / 2; k++) { const p = re[k] * re[k] + im[k] * im[k]; mag[k] = p; s += p; lg += Math.log(p + 1e-9); if (k < 19) lo += p; const q = Math.sqrt(p); ms += q; mc += q * k; }
    if (s < 1e-6) { prev = null; continue; } // silence
    const b = bank.map((o) => { let v = 0; for (const [k, w] of o) v += mag[k] * w; return Math.log(v + 1e-6); });
    mf.push(dct.map((d) => { let v = 0; for (let m = 0; m < M; m++) v += d[m] * b[m]; return v / M; }));
    cen.push(Math.log(mc / ms)); flat.push(lg / (N / 2) - Math.log(s / (N / 2)));
    let a = 0, k = 1;
    for (; k < N / 2 && a < 0.85 * s; k++) a += mag[k];
    roll.push(Math.log(k)); rms.push(Math.log(e / N + 1e-8) / 2); zc.push(z / N); low.push(lo / s);
    flux.push(prev ? b.reduce((f, v, m) => f + Math.max(0, v - prev[m]), 0) / M : 0); prev = b;
    const c = new Array(12).fill(0);
    for (let j = 1; j < N / 2; j++) if (pitch[j] >= 0) c[pitch[j]] += Math.sqrt(mag[j]);
    const cm = Math.hypot(...c) || 1;
    ch.push(c.map((v) => v / cm));
    octaves.forEach(([p, q], i) => {
      const y = Array.from(mag.subarray(p, q)).sort((u, v) => u - v), w = Math.max(1, Math.round(y.length * 0.15));
      con[i].push(Math.log(mean(y.slice(-w)) + 1e-9) - Math.log(mean(y.slice(0, w)) + 1e-9));
    });
  }
  const out = {};
  for (let c = 1; c < 20; c++) { const v = mf.map((r) => r[c]); out['mm' + c] = mean(v); out['ms' + c] = std(v); if (c < 13) out['md' + c] = std(v.slice(1).map((q, i) => q - v[i])); }
  con.forEach((v, i) => { out['cm' + i] = mean(v); out['cs' + i] = std(v); });
  for (const [k, v] of Object.entries({ cen, flat, roll, rms, zc, low })) { out[k + 'M'] = mean(v); out[k + 'S'] = std(v); }
  out.fluxM = mean(flux); out.fluxS = std(flux); out.wide = Math.log((side + 1e-6) / (mid + 1e-6));
  // The beat: how much the attacks look like themselves a moment later.
  const fz = flux.map((v) => v - out.fluxM), v0 = mean(fz.map((v) => v * v)) + 1e-9, fps = SR / H, ac = [];
  for (let l = 0; l <= 120; l++) { let s = 0; for (let i = l; i < fz.length; i++) s += fz[i] * fz[i - l]; ac.push(s / (fz.length - l) / v0); }
  out.pulse = -1;
  let beat = 16;
  for (let l = 16; l <= 64; l++) { const v = (ac[l] + 0.5 * (ac[2 * l] || 0)) * Math.exp(-0.5 * (Math.log2(60 * fps / l / 115) / 0.9) ** 2); if (v > out.pulse) { out.pulse = v; beat = l; } }
  out.tempo = Math.log2(60 * fps / beat); out.fast = Math.max(...ac.slice(8, 16));
  const cm = Array.from({ length: 12 }, (_, i) => mean(ch.map((c) => c[i])));
  const [major, minor] = KEYS.map((key) => { let best = -1, at = 0; for (let r = 0; r < 12; r++) { const v = match(cm, key.map((_, i) => key[(i - r + 12) % 12])); if (v > best) { best = v; at = r; } } return [best, at]; });
  out.major = major[0]; out.minor = minor[0]; out.tonal = std(cm); out.key = major[0] > minor[0] ? major[1] : 12 + minor[1];
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  out.steady = mean(ch.map((c, i) => (i ? dot(c, ch[i - 1]) : 0)));
  const parts = [], lag = [];
  for (let i = 0; i + 8 <= ch.length; i += 8) { const c = new Array(12).fill(0); for (let j = 0; j < 8; j++) for (let k = 0; k < 12; k++) c[k] += ch[i + j][k]; const g = Math.hypot(...c); parts.push(c.map((v) => v / g)); }
  for (let l = 8; l < parts.length * 0.6; l++) { let s = 0; for (let i = l; i < parts.length; i++) s += dot(parts[i], parts[i - l]); lag.push(s / (parts.length - l)); }
  out.repeat = Math.max(...lag); out.repeatR = out.repeat - median(lag);
  return out;
}
