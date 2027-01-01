import { mount } from 'svelte';
import './style.css';
import './art.css';
import App from './App.svelte';
import { loadCatalog } from './lib/catalog.js';
import { loadWall, wall } from './lib/wall.svelte.js';
import { refused } from './lib/store.js';
import { pastedLinks, takenOut, splits } from './lib/marks.svelte.js';

const target = document.getElementById('app');
// GitHub Pages lets a browser keep an old page for ten minutes. If there is a newer build, take it, once.
fetch(location.pathname, { cache: 'no-cache' }).then((r) => r.text()).then((html) => {
  const build = html.match(/assets\/index-[\w-]+\.js/)?.[0];
  if (!build || [...document.scripts].some((s) => s.src.includes(build)) || sessionStorage.getItem('shoegaze.v') === build) return;
  sessionStorage.setItem('shoegaze.v', build);
  location.reload();
}).catch(() => {});
const start = () => loadWall().then(() => loadCatalog(Object.keys(refused()), pastedLinks(), takenOut(), splits(), wall.added))
  .then((catalog) => {
    // The loading screen lies over the page and fades away.
    const wait = document.getElementById('wait');
    if (wait) { wait.removeAttribute('role'); wait.setAttribute('aria-hidden', 'true'); setTimeout(() => wait.remove(), 1200); }
    mount(App, { target, props: { catalog } });
    requestAnimationFrame(() => requestAnimationFrame(() => wait?.classList.add('ready')));
  })
  .catch((error) => {
    console.error(error);
    const again = document.createElement('button'), text = document.createElement('p');
    text.textContent = navigator.onLine === false ? 'You are offline.' : 'The songs did not load.';
    again.textContent = 'Try Again'; again.onclick = () => location.reload();
    const box = document.createElement('div'); box.id = 'wait'; box.className = 'failed'; box.append(...['soft', 'sharp'].map((x) => Object.assign(document.createElement('i'), { className: x })), text, again);
    document.getElementById('wait')?.remove(); target.replaceChildren(box);
  });
start();

// The ring around a button is for people who move with the keyboard: Tab or the arrows turn it on, a click turns it off.
addEventListener('keydown', (e) => { if (e.key === 'Tab' || e.key.startsWith('Arrow')) document.documentElement.classList.add('keys'); }, true);
addEventListener('pointerdown', () => document.documentElement.classList.remove('keys'), true);
