// The colors of the whole site. The button on top picks another palette: one of the looks of the photo page, or the sunset it started with.
// Everything comes from five colors of a look: dark, middle, light, another one, and the light that leaks in.
import { store } from './store.js';
import { title } from './words.js';
import { LOOKS } from './haze.js';
import { rgb, shades } from './shades.js';
import { wear } from './skies.js';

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
let worn = [];
function put(name) {
  const look = made4(name) || find(name), made = name !== HOME && look && shades(look), root = document.documentElement;
  wear(made); // the skies and covers that are painted from now on
  // Only what was put here before: the place of the video is kept on the same element (spot.js).
  for (const key of worn) root.style.removeProperty(key);
  worn = Object.keys(made?.vars || {});
  for (const key of worn) root.style.setProperty(key, made.vars[key]);
  const top = made ? made.skies[0][0].split(',')[0] : '#50528c';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', top);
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
