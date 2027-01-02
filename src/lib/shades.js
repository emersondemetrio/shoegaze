// All the colors of the site, out of the five of a look. No page code in here, so every look and every cover can be tested (tools/shades.test.mjs).
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, f) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * f)); };
const light = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// Moves a color to black or white until the other one can be read on it.
const until = (color, other, ratio, to) => { let c = color; for (let i = 0; i < 40 && contrast(c, other) < ratio; i++) c = mix(c, to, 0.06); return c; };

export function shades({ sky: [dark, middle, pale], other, leak }) {
  const ink = mix(pale, '#ffffff', 0.75), night = until(mix(dark, middle, 0.08), ink, 14, '#000000');
  const hot = until(middle, night, 5, '#ffffff'), ember = until(leak, night, 5, '#ffffff'), glow = until(mix(hot, pale, 0.5), night, 9, '#ffffff');
  const soft = until(mix(pale, night, 0.22), night, 7, '#ffffff');
  // Words stand on the sky, so it stays dark enough. Only the line of light near the ground may shine.
  const calm = (c) => until(c, ink, 3.6, dark === '#6b5a78' ? '#4a3c62' : dark);
  const dusk = (a, b, c) => [mix(dark, a, 0.6), mix(dark, a, 0.85), mix(a, b, 0.35), mix(a, b, 0.7), mix(b, c, 0.35)].map(calm).concat(c, mix(c, pale, 0.25), mix(c, night, 0.5)).join(',');
  const cloud = (c) => until(c, ink, 2.4, dark);
  // In a gray look the color of what is on says too little. There it is white, and what is off steps back.
  const gray = Math.max(...rgb(glow)) - Math.min(...rgb(glow)) < 40, back = mix(ink, night, 0.34);
  // The knobs and the lamps. The first knob and the grade are on the warm side of the look, the other knob is on its other side. No lamp is so dark that it looks off.
  // Play is the brightest button of all. A color gets stronger until it shines on the dark, and stays a color. A gray one would look switched off, so there it is lit: the light color of the look.
  const pure = (h) => { const c = rgb(h); return (Math.max(...c) - Math.min(...c)) / Math.max(1, ...c); };
  const vivid = (c) => { for (let i = 0; i < 60 && contrast(c, night) < 6; i++) { const x = rgb(c); c = Math.max(...x) < 245 ? hex(x.map((v) => v * 1.05 + 0.5)) : mix(c, '#ffffff', 0.05); } return c; };
  const alive = (c) => pure(c) > 0.36 || contrast(c, night) >= 8;
  const two = [vivid(middle), vivid(leak)], play = two.every(alive) ? two : two.some((c) => pure(c) > 0.36) && pure(middle) > 0.36 ? [two[0], two[0]] : [until(mix(pale, '#ffffff', 0.45), night, 12, '#ffffff'), until(mix(pale, middle, 0.12), night, 9, '#ffffff')];
  const teal = until(mix(other, pale, 0.4), night, 5, '#ffffff'), lit = (c, ratio) => until(c, night, ratio, '#ffffff'), white = mix(glow, '#ffffff', 0.55);
  const lamps = gray ? { '--k1': '#ffffff', '--k2': mix(glow, '#ffffff', 0.4), '--k3': glow, '--j1': mix(glow, '#ffffff', 0.6), '--j2': mix(glow, '#ffffff', 0.15), '--j3': mix(glow, night, 0.18), '--warm': '#ffffff', '--cool': '#ffffff', '--pink': '#ffffff', '--here1': white, '--here2': white }
    : { '--k1': mix(glow, '#ffffff', 0.2), '--k2': mix(glow, hot, 0.5), '--k3': mix(hot, ember, 0.55), '--j1': mix(teal, '#ffffff', 0.38), '--j2': teal, '--j3': lit(mix(teal, other, 0.4), 4.5), '--warm': lit(glow, 8), '--cool': lit(mix(teal, other, 0.2), 6.5), '--pink': lit(hot, 6.5), '--here1': lit(mix(teal, other, 0.25), 5.5), '--here2': lit(leak, 5) };
  return {
    night,
    skies: [[dusk(other, middle, ember), cloud(mix(middle, pale, 0.5)), cloud(middle), 0.8], [dusk(mix(other, middle, 0.3), middle, ember), cloud(mix(pale, middle, 0.5)), cloud(other), 0.8],
      [dusk(other, mix(middle, pale, 0.2), mix(ember, middle, 0.4)), cloud(middle), cloud(mix(other, pale, 0.3)), 0.8]],
    covers: [[night, other, middle, pale], [night, dark, middle, leak], [other, mix(other, middle, 0.5), middle, pale], [dark, other, mix(middle, pale, 0.5), pale], [night, mix(dark, middle, 0.5), middle, leak],
      [dark, middle, pale, other], [night, other, mix(other, pale, 0.5), middle]].map((four) => four.map(rgb)),
    vars: { ...(gray && { '--on': '#ffffff', '--idle': back, '--dull': back }), '--teal': teal, ...lamps, '--off': gray ? back : mix(ink, night, 0.42), '--night': night, '--dark': rgb(night).join(' '), '--ink': ink, '--soft': soft, '--glow': glow, '--peach': until(mix(hot, pale, 0.4), night, 7, '#ffffff'), '--h1': play[0], '--h2': play[1], '--none': mix(night, middle, 0.3),
      '--g1': rgb(mix(other, '#ffffff', 0.2)).join(' '), '--g2': rgb(leak).join(' '), '--g3': rgb(other).join(' '), '--g4': rgb(leak).join(' '), '--c1': other, '--c2': middle, '--c3': pale, '--c4': leak },
  };
}
