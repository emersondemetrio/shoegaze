'use strict';
const REPO = 'emersondemetrio/shoegaze';
const PAGE = 100;
const $ = (id) => document.getElementById(id);
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('shoegaze.' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('shoegaze.' + key, JSON.stringify(value)); } catch { /* private window */ } },
};
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const nameOf = (s) => (s.artist ? `${s.artist} - ${s.title}` : s.title);

// Opening /#me once turns on the buttons that write to the repo. The workflow checks the author anyway.
if (location.hash === '#me') { store.set('me', true); history.replaceState(null, '', location.pathname); }
const me = store.get('me', false);

let songs = [];
let marks = store.get('marks', {});   // id -> 'love' | 'unlove' | 'skip', until the repo has it
let tab = 'wall', search = '', shown = PAGE;
let queue = [], current = null, player = null, ready = false;

const byId = (id) => songs.find((s) => s.id === id);
const onWall = (s) => (marks[s.id] ? marks[s.id] === 'love' : Boolean(s.loved));
const isSkipped = (s) => (marks[s.id] ? marks[s.id] === 'skip' : Boolean(s.skipped));
const loved = () => songs.filter(onWall).sort((a, b) => (b.loved || '9').localeCompare(a.loved || '9'));

function mark(song, verb) {
  const next = verb === 'love' && onWall(song) ? 'unlove' : verb;
  if ((next === 'love' && song.loved && !song.skipped) || (next === 'unlove' && !song.loved)) delete marks[song.id];
  else marks[song.id] = next;
  store.set('marks', marks);
  render();
}

// Links to the song or its album come first, then the artist's own pages, then a search.
function linksOf(s) {
  const out = [];
  const video = s.videos?.find((x) => !x.gone);
  for (const [site, url] of Object.entries(s.links || {})) out.push([site, url]);
  for (const [site, url] of Object.entries(s.artistLinks || {})) if (!s.links?.[site]) out.push([`${site} (artist)`, url]);
  if (video) out.push(['youtube', `https://www.youtube.com/watch?v=${video.v}&t=${video.t}s`]);
  const q = encodeURIComponent(`${s.artist} ${s.title}`);
  if (!out.some(([site]) => site.startsWith('bandcamp'))) out.push(['look on bandcamp', `https://bandcamp.com/search?q=${q}`]);
  if (!out.some(([site]) => site.startsWith('soundcloud'))) out.push(['look on soundcloud', `https://soundcloud.com/search?q=${q}`]);
  return out.filter(([, url]) => /^https?:/.test(url)).map(([textContent, href]) => el('a', { textContent, href, target: '_blank', rel: 'noopener' }));
}
const albumOf = (s) => (s.album ? s.album + (s.year ? `, ${s.year}` : '') : '');

/* ---------- views ---------- */
const hash = (text) => [...text].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);

function wallView() {
  const list = loved();
  if (!list.length) return el('p', { className: 'empty', textContent: 'nothing here yet. the songs are still somewhere in the pile.' });
  const ul = el('ul', { className: 'wall' });
  for (const s of list) {
    const h = hash(nameOf(s));
    const b = el('button', { onclick: () => play(s, loved()) }, s.title, el('small', { textContent: s.artist }));
    b.style.setProperty('--size', `clamp(24px, ${3 + (h % 5) * 0.7}vw, ${34 + (h % 5) * 9}px)`);
    b.style.setProperty('--tint', `hsl(${[174, 22, 280, 340, 200][h % 5]} 75% 88%)`);
    ul.append(el('li', { className: current && current.id === s.id ? 'on' : '' }, b));
  }
  return ul;
}

const placeOf = (s) => s.videos?.[0]?.from || 'found elsewhere';
function pileSongs() {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return songs.filter((s) => !isSkipped(s) && !onWall(s) && words.every((w) => `${nameOf(s)} ${s.album || ''}`.toLowerCase().includes(w)));
}

function pileList() {
  const list = pileSongs();
  const box = el('div');
  if (!list.length) box.append(el('p', { className: 'empty', textContent: search ? 'no song by that name in here.' : 'you heard them all.' }));
  let volume = '', ul;
  for (const s of list.slice(0, shown)) {
    if (placeOf(s) !== volume) { volume = placeOf(s); box.append(el('h2', { textContent: volume }), ul = el('ul')); }
    const playButton = el('button', { className: 'play', onclick: () => play(s, pileSongs()) }, s.title, ' ', el('span', { textContent: [s.artist, albumOf(s)].filter(Boolean).join(' · ') }));
    const love = el('button', { className: 'act', textContent: 'love', onclick: () => mark(s, 'love') });
    const skip = el('button', { className: 'act', textContent: 'skip', onclick: () => mark(s, 'skip') });
    love.setAttribute('aria-label', `Love ${nameOf(s)}`);
    skip.setAttribute('aria-label', `Skip ${nameOf(s)}`);
    ul.append(el('li', { className: current && current.id === s.id ? 'on' : '' }, el('div', { className: 'song' }, playButton, el('div', { className: 'links' }, ...linksOf(s))), love, skip));
  }
  if (list.length > shown) box.append(el('button', { className: 'more', textContent: `more (${list.length - shown} left)`, onclick: () => { shown += PAGE; render(); } }));
  return box;
}

function pileView() {
  const input = el('input', { id: 'search', type: 'search', placeholder: 'find a band, a song or an album', value: search });
  input.setAttribute('aria-label', 'Find a band, a song or an album');
  const count = el('span', { id: 'count' });
  input.oninput = () => { search = input.value; shown = PAGE; refreshPile(); };
  return el('section', { className: 'pile' }, el('div', { className: 'tools' }, input, count), el('div', { id: 'list' }));
}
function refreshPile() {
  $('list').replaceChildren(pileList());
  $('count').textContent = `${pileSongs().length} songs to hear`;
}

function render() {
  for (const b of document.querySelectorAll('[data-tab]')) {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  if (tab === 'pile') { if (!$('list')) $('main').replaceChildren(pileView()); refreshPile(); }
  else $('main').replaceChildren(wallView());
  const n = Object.keys(marks).length;
  $('save').hidden = !(me && n);
  $('save-count').textContent = `${n} unsaved`;
  if (current) {
    const on = onWall(current);
    $('heart').setAttribute('aria-pressed', on);
    $('heart').textContent = on ? 'loved' : 'love';
  }
}

/* ---------- player ---------- */
function loadPlayer() {
  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('player', {
      playerVars: { playsinline: 1, rel: 0 },
      events: {
        onReady: () => { ready = true; if (current) start(current); },
        onStateChange: (e) => { if (e.data === YT.PlayerState.ENDED) step(1); },
        onError: () => {
          $('now-error').textContent = 'YouTube will not play this one here. The youtube link opens it there.';
          $('now-error').hidden = false;
        },
      },
    });
  };
  document.head.append(el('script', { src: 'https://www.youtube.com/iframe_api' }));
}
const videoOf = (s) => s?.videos?.find((x) => !x.gone && !x.noembed);
const start = (s) => { const x = videoOf(s); if (x) player.loadVideoById({ videoId: x.v, startSeconds: x.t }); };

function play(song, list) {
  if (list) queue = list;
  current = song;
  const video = videoOf(song);
  const embed = !video && /^https:\/\/(bandcamp\.com\/EmbeddedPlayer\/|w\.soundcloud\.com\/player\/)/.test(song.embed || '') ? song.embed : '';
  $('dock').hidden = false;
  document.body.classList.add('playing');
  $('now-title').textContent = nameOf(song);
  $('now-album').textContent = albumOf(song);
  $('now-links').replaceChildren(...linksOf(song));
  $('now-note').textContent = song.note || '';
  $('now-note').hidden = !song.note;
  $('now-error').hidden = Boolean(video || embed);
  $('now-error').textContent = 'This one only plays on its own page. Use a link below.';
  $('yt').hidden = !video;
  $('other').hidden = !embed;
  $('other').replaceChildren(...(embed ? [el('iframe', { src: embed, title: nameOf(song), allow: 'autoplay' })] : []));
  if (!video) { if (ready) player.stopVideo(); }
  else if (ready) start(song);
  else if (!window.onYouTubeIframeAPIReady) loadPlayer();
  render();
}
function step(by) {
  const at = queue.findIndex((s) => s.id === current.id);
  const next = queue[at + by];
  if (next) play(next);
}
// A song inside a long mix ends where the next one starts.
setInterval(() => {
  const end = videoOf(current)?.e;
  if (!ready || !end || player.getPlayerState?.() !== 1) return;
  const now = player.getCurrentTime();
  if (now >= end && now < end + 5) step(1);
}, 500);

/* ---------- saving ---------- */
function openIssue(lines) {
  const body = '```\n' + lines.join('\n') + '\n```';
  const url = `https://github.com/${REPO}/issues/new?${new URLSearchParams({ title: `wall: ${lines.length} change${lines.length > 1 ? 's' : ''}`, body })}`;
  window.open(url, '_blank', 'noopener');
}

/* ---------- start ---------- */
for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => { tab = b.dataset.tab; render(); };
for (const n of document.querySelectorAll('nav .mine')) n.hidden = !me;
$('random').onclick = () => {
  const list = loved().length ? loved() : pileSongs();
  if (!list.length) return;
  const mixed = list.map((s) => [Math.random(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  play(mixed[0], mixed);
};
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);
$('heart').onclick = () => mark(current, 'love');
// 150 lines keep the address short enough for GitHub. The rest stays for the next save.
$('save-go').onclick = () => openIssue(Object.entries(marks).slice(0, 150).map(([id, verb]) => `${verb} ${id}`));
$('add-open').onclick = () => $('add').showModal();
$('add-close').onclick = () => $('add').close();
$('add-form').onsubmit = (e) => {
  const [url, artist, title, album, note] = ['url', 'artist', 'title', 'album', 'note'].map((x) => $(`add-${x}`).value.trim());
  const known = /^https:\/\/([\w-]+\.)*(bandcamp\.com|soundcloud\.com|youtube\.com|youtu\.be)\//.test(url);
  const problem = url && !/^https?:\/\/\S+$/.test(url) ? 'That link does not look right.' : !known && !(artist && title) ? 'Fill in the artist and the title too.' : '';
  $('add-error').textContent = problem;
  if (problem) { e.preventDefault(); return; }
  openIssue(['add ' + JSON.stringify({ url, artist, title, album, note })]);
  e.target.reset();
};

const read = (name) => fetch(`data/${name}.json`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });
Promise.all([read('songs'), read('links')]).then(([data, links]) => {
  // songs.json is written by hand or by an add, so it wins over what the search found.
  songs = data.songs.map((s) => { const x = links[s.id] || {}; return { ...s, album: s.album || x.album, year: s.year || (s.album ? undefined : x.year), links: { ...x.links, ...s.links }, artistLinks: x.artistLinks }; });
  // Forget the marks that the repo already has.
  for (const [id, verb] of Object.entries(marks)) {
    const s = byId(id);
    if (!s || (verb === 'love' && s.loved) || (verb === 'unlove' && !s.loved) || (verb === 'skip' && s.skipped)) delete marks[id];
  }
  store.set('marks', marks);
  if (!loved().length) tab = 'pile';
  render();
}).catch(() => { $('main').replaceChildren(el('p', { className: 'empty', textContent: 'the songs did not load. try again in a minute.' })); });
