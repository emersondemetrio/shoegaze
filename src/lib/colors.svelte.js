// The colors of the whole site. The button on top picks another palette: one of the looks of the photo page, or the sunset it started with.
// Everything comes from five colors of a look: dark, middle, light, another one, and the light that leaks in.
import { store } from './store.js';
import { title } from './words.js';
import { LOOKS } from './haze.js';
import { wear } from './skies.js';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, f) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * f)); };
const light = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// Moves a color to black or white until the other one can be read on it.
const until = (color, other, ratio, to) => { let c = color; for (let i = 0; i < 40 && contrast(c, other) < ratio; i++) c = mix(c, to, 0.06); return c; };

function shades({ sky: [dark, middle, pale], other, leak }) {
  const ink = mix(pale, '#ffffff', 0.75), night = until(mix(dark, middle, 0.08), ink, 14, '#000000');
  const hot = until(middle, night, 5, '#ffffff'), ember = until(leak, night, 5, '#ffffff'), glow = until(mix(hot, pale, 0.5), night, 9, '#ffffff');
  const soft = until(mix(pale, night, 0.22), night, 7, '#ffffff');
  // Words stand on the sky, so it stays dark enough. Only the line of light near the ground may shine.
  const calm = (c) => until(c, ink, 3.6, dark === '#6b5a78' ? '#4a3c62' : dark);
  const dusk = (a, b, c) => [mix(dark, a, 0.6), mix(dark, a, 0.85), mix(a, b, 0.35), mix(a, b, 0.7), mix(b, c, 0.35)].map(calm).concat(c, mix(c, pale, 0.25), mix(c, night, 0.5)).join(',');
  const cloud = (c) => until(c, ink, 2.4, dark);
  // In a gray look the color of what is on says too little. There it is white, and what is off steps back.
  const gray = Math.max(...rgb(glow)) - Math.min(...rgb(glow)) < 40, back = until(mix(soft, night, 0.42), night, 4.6, '#ffffff');
  // The knobs and the lamps. The first knob and the grade are on the warm side of the look, the other knob is on its other side. No lamp is so dark that it looks off.
  const teal = until(mix(other, pale, 0.4), night, 5, '#ffffff'), lit = (c, ratio) => until(c, night, ratio, '#ffffff'), white = mix(glow, '#ffffff', 0.55);
  const lamps = gray ? { '--k1': '#ffffff', '--k2': mix(glow, '#ffffff', 0.4), '--k3': glow, '--j1': mix(glow, '#ffffff', 0.6), '--j2': mix(glow, '#ffffff', 0.15), '--j3': mix(glow, night, 0.18), '--warm': '#ffffff', '--cool': '#ffffff', '--pink': '#ffffff', '--here1': white, '--here2': white }
    : { '--k1': mix(glow, '#ffffff', 0.2), '--k2': mix(glow, hot, 0.5), '--k3': mix(hot, ember, 0.55), '--j1': mix(teal, '#ffffff', 0.38), '--j2': teal, '--j3': lit(mix(teal, other, 0.4), 4.5), '--warm': lit(glow, 8), '--cool': lit(mix(teal, other, 0.2), 6.5), '--pink': lit(hot, 6.5), '--here1': lit(mix(teal, other, 0.25), 5.5), '--here2': lit(leak, 5) };
  return {
    night,
    skies: [[dusk(other, middle, ember), cloud(mix(middle, pale, 0.5)), cloud(middle), 0.8], [dusk(mix(other, middle, 0.3), middle, ember), cloud(mix(pale, middle, 0.5)), cloud(other), 0.8],
      [dusk(other, mix(middle, pale, 0.2), mix(ember, middle, 0.4)), cloud(middle), cloud(mix(other, pale, 0.3)), 0.8]],
    covers: [[night, other, middle, pale], [night, dark, middle, leak], [other, mix(other, middle, 0.5), middle, pale], [dark, other, mix(middle, pale, 0.5), pale], [night, mix(dark, middle, 0.5), middle, leak],
      [dark, middle, pale, other], [night, other, mix(other, pale, 0.5), middle]].map((four) => four.map(rgb)),
    vars: { ...(gray && { '--on': '#ffffff', '--idle': back, '--dull': back }), '--teal': teal, ...lamps, '--off': gray ? back : mix(ink, night, 0.42), '--night': night, '--dark': rgb(night).join(' '), '--ink': ink, '--soft': soft, '--glow': glow, '--peach': until(mix(hot, pale, 0.4), night, 7, '#ffffff'), '--h1': hot, '--h2': ember, '--none': mix(night, middle, 0.3),
      '--g1': rgb(mix(other, '#ffffff', 0.2)).join(' '), '--g2': rgb(leak).join(' '), '--g3': rgb(other).join(' '), '--g4': rgb(leak).join(' '), '--c1': other, '--c2': middle, '--c3': pale, '--c4': leak },
  };
}

const find = (name) => LOOKS.find((l) => l.name === name);
// The colors of a real cover are a look too: four of them, from dark to light. The strongest one is the light that leaks in.
const strong = (h) => { const c = rgb(h); return Math.max(...c) - Math.min(...c); };
const made4 = (name) => { if (name?.[0] !== '#') return; const [a, b, c, d] = name.split(' '); return { sky: [a, c, d], other: b, leak: [b, c, d].sort((x, y) => strong(y) - strong(x))[0] }; };
export const fourOf = (name) => (name[0] === '#' ? name.split(' ') : PALETTES.find((p) => p.name === name).four);
export const called = (name) => (name[0] === '#' ? 'The Cover of the Song' : title(name));
const HOME = 'sunset'; // the colors in style.css and skies.js, so nothing is made for it
// The first visit gets any of them. From then on they stay, until you change them.
export const colors = $state({ auto: store.get('auto') === '1', name: (find(store.get('colors')) || LOOKS[Math.floor(Math.random() * LOOKS.length)]).name });
let tell = () => {}; // your account keeps them for your other devices (account.svelte.js)
export const onwear = (f) => { tell = f; };
// In the order of the photo page. The sunset is the last one, and then it starts again.
export const PALETTES = LOOKS.map(({ name, by, sky, other, leak }) => ({ name, by, four: name === HOME ? ['#66629d', '#ac6ca0', '#f05c5e', '#fe5402'] : [other, sky[1], sky[2], leak] }));
function put(name) {
  const look = made4(name) || find(name), made = name !== HOME && look && shades(look), root = document.documentElement;
  wear(made); // the skies and covers that are painted from now on
  for (const key of [...root.style].filter((k) => k.startsWith('--') && k !== '--sky')) root.style.removeProperty(key);
  if (made) for (const [key, value] of Object.entries(made.vars)) root.style.setProperty(key, value);
  const top = made ? made.skies[0][0].split(',')[0] : '#50528c';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', top);
  // For the loading screen of the next visit.
  store.set('wait', made ? `linear-gradient(${top},${made.skies[0][0].split(',').slice(2, 4)},${made.vars['--h2']} 91%,${made.night})` : '');
  if (name[0] !== '#') store.set('colors', name);
  colors.name = name;
}
put(colors.name);
export const wearColors = (name) => { setAuto(false); put(name); tell(name); };
function setAuto(on) { colors.auto = on; store.set('auto', on ? '1' : ''); }
export const wearAuto = () => { setAuto(true); tell('auto'); };
// With Auto on: the colors of the song that plays (looks.svelte.js). They come slowly, not in one blink.
const calm = matchMedia('(prefers-reduced-motion:reduce)');
let melting;
export function wearSong(name) {
  if (!colors.auto || name === colors.name) return;
  const root = document.documentElement;
  if (!calm.matches) { root.classList.add('melt'); clearTimeout(melting); melting = setTimeout(() => root.classList.remove('melt'), 2700); }
  put(name);
}
// What the account says. Nothing goes back.
export const wearQuietly = (name) => { if (name === 'auto') { setAuto(true); return; } if (!find(name)) return; setAuto(false); if (name !== colors.name) put(name); };
export function nextColors() {
  // After the last one comes Auto, and then it starts again.
  if (!colors.auto && colors.name === PALETTES.at(-1).name) { wearAuto(); return 'Auto'; }
  const { name, by } = PALETTES[colors.auto ? 0 : PALETTES.findIndex((p) => p.name === colors.name) + 1];
  wearColors(name);
  return by ? `${title(name)}, ${title(by)}` : title(name);
}
