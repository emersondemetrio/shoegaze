// Turns pixels (RGB, 3 bytes each) into a JPEG. Baseline, no packages: the tables are the ones from the standard.
const ZIG = [0,1,8,16,9,2,3,10,17,24,32,25,18,11,4,5,12,19,26,33,40,48,41,34,27,20,13,6,7,14,21,28,35,42,49,56,57,50,43,36,29,22,15,23,30,37,44,51,58,59,52,45,38,31,39,46,53,60,61,54,47,55,62,63];
const LIGHT = [16,11,10,16,24,40,51,61,12,12,14,19,26,58,60,55,14,13,16,24,40,57,69,56,14,17,22,29,51,87,80,62,18,22,37,56,68,109,103,77,24,35,55,64,81,104,113,92,49,64,78,87,103,121,120,101,72,92,95,98,112,100,103,99];
const COLOR = [17,18,24,47,99,99,99,99,18,21,26,66,99,99,99,99,24,26,56,99,99,99,99,99,47,66,99,99,99,99,99,99,...Array(32).fill(99)];
const DC = [[0,1,5,1,1,1,1,1,1,0,0,0,0,0,0,0], [0,3,1,1,1,1,1,1,1,1,1,0,0,0,0,0]], STEPS = [0,1,2,3,4,5,6,7,8,9,10,11];
const AC = [[0,2,1,3,3,2,4,3,5,5,4,4,0,0,1,125], [0,2,1,2,4,4,3,4,7,5,4,4,0,1,2,119]];
const hex = (s) => [...Buffer.from(s, 'hex')];
const ACV = [
  hex('01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa'),
  hex('0001020311040521311206415107617113223281081442 91a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa'.replace(' ', '')),
];
function codes(counts, values) { const out = []; let code = 0, k = 0; counts.forEach((n, i) => { while (n--) out[values[k++]] = [code++, i + 1]; code <<= 1; }); return out; }
const HD = DC.map((c) => codes(c, STEPS)), HA = AC.map((c, i) => codes(c, ACV[i]));
const COS = Array.from({ length: 64 }, (_, i) => Math.cos(((i & 7) * 2 + 1) * (i >> 3) * Math.PI / 16) * ((i >> 3) ? 0.5 : Math.SQRT1_2 / 2));

export function jpeg(rgb, W, H, quality = 86) {
  const scale = quality < 50 ? 5000 / quality : 200 - quality * 2, table = (t) => t.map((v) => Math.max(1, Math.min(255, Math.floor((v * scale + 50) / 100))));
  const Q = [table(LIGHT), table(COLOR)], word = (n) => [n >> 8, n & 255];
  const out = [0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0];
  Q.forEach((q, i) => out.push(0xff, 0xdb, 0, 67, i, ...ZIG.map((z) => q[z])));
  out.push(0xff, 0xc0, 0, 17, 8, ...word(H), ...word(W), 3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1);
  for (const i of [0, 1]) out.push(0xff, 0xc4, 0, 31, i, ...DC[i], ...STEPS, 0xff, 0xc4, ...word(19 + ACV[i].length), 16 + i, ...AC[i], ...ACV[i]);
  out.push(0xff, 0xda, 0, 12, 3, 1, 0, 2, 0x11, 3, 0x11, 0, 63, 0);
  let held = 0, bits = 0;
  const put = ([code, n]) => { held = (held << n) | code; bits += n; while (bits >= 8) { const b = (held >> (bits - 8)) & 255; out.push(b); if (b === 255) out.push(0); bits -= 8; } held &= (1 << bits) - 1; };
  const size = (v) => 32 - Math.clz32(Math.abs(v)), rest = (v, n) => [v < 0 ? v + (1 << n) - 1 : v, n];
  const block = new Float64Array(64), half = new Float64Array(64), last = [0, 0, 0];
  for (let by = 0; by < H; by += 8) for (let bx = 0; bx < W; bx += 8) for (let c = 0; c < 3; c++) {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const o = (Math.min(by + y, H - 1) * W + Math.min(bx + x, W - 1)) * 3, r = rgb[o], g = rgb[o + 1], b = rgb[o + 2];
      block[y * 8 + x] = c === 0 ? 0.299 * r + 0.587 * g + 0.114 * b - 128 : c === 1 ? -0.168736 * r - 0.331264 * g + 0.5 * b : 0.5 * r - 0.418688 * g - 0.081312 * b;
    }
    for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) { let s = 0; for (let x = 0; x < 8; x++) s += block[y * 8 + x] * COS[u * 8 + x]; half[y * 8 + u] = s; }
    const q = Q[c ? 1 : 0], v = ZIG.map((z) => { const u = z & 7, w = z >> 3; let s = 0; for (let y = 0; y < 8; y++) s += half[y * 8 + u] * COS[w * 8 + y]; return Math.round(s / q[z]); });
    const d = v[0] - last[c], hd = HD[c ? 1 : 0], ha = HA[c ? 1 : 0]; last[c] = v[0];
    let n = size(d); put(hd[n]); if (n) put(rest(d, n));
    let end = 63, run = 0; while (end && !v[end]) end--;
    for (let k = 1; k <= end; k++) { if (!v[k]) { run++; continue; } while (run > 15) { put(ha[0xf0]); run -= 16; } n = size(v[k]); put(ha[run * 16 + n]); put(rest(v[k], n)); run = 0; }
    if (end < 63) put(ha[0]);
  }
  if (bits) put([(1 << (8 - bits)) - 1, 8 - bits]);
  out.push(0xff, 0xd9);
  return Buffer.from(out);
}
