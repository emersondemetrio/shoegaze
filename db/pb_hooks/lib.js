// What the routes share. PocketBase runs every route on its own, so each one asks for this file.
const day = (x) => x === '' || (typeof x === 'string' && x.length <= 30 && !isNaN(Date.parse(x)));
const url = (x) => typeof x === 'string' && x.length < 500 && /^https?:\/\/[^\s]+$/.test(x);
const host = (x) => (String(x).match(/^https:\/\/([a-z0-9.-]+)(\/|$)/i) || [])[1] || '';
const MOODS = ['colorful', 'dark', 'dreamy', 'electronic', 'hazy', 'melancholic'];
const OK = {
  songs: { split: (x) => x === null || (!!x && typeof x === 'object' && Object.keys(x).length === 2 && /^[\w-]{11}$/.test(x.v) && Array.isArray(x.songs) && x.songs.length > 1 && x.songs.length <= 100 && JSON.stringify(x).length < 19000
      && x.songs.every((s) => !!s && s.t >= 0 && s.t < 1e6 && typeof s.title === 'string' && s.title.trim().length > 0 && s.title.length <= 200)),
    star: day, nope: day, gone: day, grade: (x) => x === Math.floor(x) && x >= 0 && x <= 10, moods: (x) => Array.isArray(x) && x.length <= MOODS.length && x.every((m) => MOODS.indexOf(m) >= 0),
    video: (x) => !!x && typeof x === 'object' && JSON.stringify(x).length < 800 && (x.on === undefined ? /^[\w-]{11}$/.test(x.v) && x.t >= 0
      : (x.on === 'soundcloud' || x.on === 'bandcamp') && url(x.link) && new RegExp('(^|\\.)' + x.on + '\\.com$', 'i').test(host(x.link))) },
  bands: { follow: day, pages: (x) => Array.isArray(x) && x.length <= 40 && x.every(url) },
  lists: { name: (x) => typeof x === 'string' && x.trim().length > 0 && x.length <= 100, songs: (x) => Array.isArray(x) && x.length <= 1000 && x.every((id) => NAME.songs.test(id)), gone: (x) => typeof x === 'boolean', open: (x) => typeof x === 'boolean' },
};
const NAME = { songs: /^[0-9a-f]{10}$/, bands: /^[^\s]{1,200}$/, lists: /^[0-9a-z]{4,12}$/ };
// These change the site for everybody, so only the admin has them.
const SITE = ['gone', 'video', 'split', 'pages'];
const TABLE = { songs: ['marks', 'song'], bands: ['bands', 'band'], lists: ['playlists', 'list'] };
const DEVICE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function body(e) {
  let x;
  try { x = JSON.parse(toString(e.request.body)); } catch (error) { throw new BadRequestError('not json'); }
  if (!x || typeof x !== 'object') throw new BadRequestError('not json');
  return x;
}
function row(app, table, filter, params) {
  try { return app.findFirstRecordByFilter(table, filter, params); } catch (error) { return null; }
}
const admin = (app) => row(app, 'users', "role = 'admin'", {});

// Somebody's stars, grades, playlists and the rest, as the site wants them. Without a name: the admin's. What was never said is left out.
function wall(app, somebody) {
  const out = { ready: false, songs: {}, bands: {}, lists: {} }, who = somebody || admin(app);
  if (!somebody) out.added = require(`${__hooks}/add.js`).added(app); // songs from YouTube links, for everybody
  if (!somebody) { out.stories = {}; for (const r of app.findRecordsByFilter('stories', "text != ''", '', 0, 0)) out.stories[r.getString('about')] = { text: r.getString('text'), at: r.getString('at') }; }
  if (!who) return out;
  out.ready = true;
  const when = (r, field) => (r.getString(field) === 'yes' ? r.getString(field + '_at') || 'yes' : '');
  for (const r of app.findRecordsByFilter('marks', 'user = {:u}', '', 0, 0, { u: who.id })) {
    const x = {};
    if (r.getString('star')) x.star = when(r, 'star');
    if (r.getString('thumbs_down')) x.nope = when(r, 'thumbs_down');
    if (r.getString('removed')) x.gone = r.getString('removed') === 'yes' ? 'yes' : '';
    if (r.getString('grade')) x.grade = Number(r.getString('grade')) || 0;
    if (r.getString('moods')) x.moods = r.getString('moods').split(/[\s,]+/).filter((m) => MOODS.indexOf(m) >= 0);
    if (r.getString('video')) try { x.video = JSON.parse(r.getString('video')); } catch (error) { /* written by hand, and wrong */ }
    if (r.getString('split')) try { x.split = JSON.parse(r.getString('split')); } catch (error) { /* written by hand, and wrong */ }
    out.songs[r.getString('song')] = x;
  }
  for (const r of app.findRecordsByFilter('bands', 'user = {:u}', '', 0, 0, { u: who.id })) {
    const x = {};
    if (r.getString('follow')) x.follow = when(r, 'follow');
    if (r.getString('pages')) x.pages = r.getString('pages').split('\n').filter(url);
    out.bands[r.getString('band')] = x;
  }
  for (const r of app.findRecordsByFilter('playlists', 'user = {:u}', '', 0, 0, { u: who.id })) {
    const gone = r.getString('removed') === 'yes';
    out.lists[r.getString('list')] = { name: r.getString('name'), songs: gone ? [] : r.getString('songs').split(/\s+/).filter((id) => NAME.songs.test(id)), at: r.getString('created'), ...(gone && { gone }), ...(r.getString('open') && { open: r.getString('open') === 'yes' }) };
  }
  return out;
}

// Bandcamp's player wants a number that is only on the song's page.
function track(link) {
  try {
    const page = $http.send({ url: link, method: 'GET', timeout: 10 });
    return (toString(page.body).match(/EmbeddedPlayer\/[^"]*track=(\d+)/) || [])[1];
  } catch (error) { return undefined; }
}

// Saves all of it, or nothing.
function save(user, x) {
  const list = [], names = x.names || {}, boss = user.getString('role') === 'admin';
  for (const kind of ['songs', 'bands', 'lists']) for (const id of Object.keys(x[kind] || {})) {
    const news = x[kind][id] || {};
    if (!NAME[kind].test(id)) throw new BadRequestError('not saved: ' + id.slice(0, 40));
    for (const field of Object.keys(news)) {
      if (!has(OK[kind], field) || (kind !== 'lists' && !boss && SITE.indexOf(field) >= 0) || !OK[kind][field](news[field])) throw new BadRequestError('not saved: ' + String(field).slice(0, 20) + ' of ' + id.slice(0, 40));
    }
    if (news.video && news.video.on === 'bandcamp' && !news.video.v) {
      const n = track(news.video.link);
      if (n) news.video = { v: 'bandcamp ' + n, on: 'bandcamp', link: n, page: news.video.link, t: 0 };
    }
    list.push([kind, id, news]);
  }
  if (list.length > 6000) throw new BadRequestError('too much');
  $app.runInTransaction((app) => {
    for (const [kind, id, news] of list) {
      const song = kind === 'songs', [table, key] = TABLE[kind];
      let r = row(app, table, 'user = {:u} && ' + key + ' = {:id}', { u: user.id, id });
      if (!r && kind === 'lists' && app.findRecordsByFilter('playlists', 'user = {:u}', '', 0, 0, { u: user.id }).length >= 500) throw new BadRequestError('too many playlists');
      if (!r) { r = new Record(app.findCollectionByNameOrId(table)); r.set('user', user.id); r.set(key, id); }
      const flag = (field, value) => { r.set(field, value ? 'yes' : 'no'); if (field !== 'removed') r.set(field + '_at', value); };
      if (kind === 'lists') {
        if (!r.getString('name') && !news.name) throw new BadRequestError('a playlist needs a name');
        if (has(news, 'name')) r.set('name', news.name.trim());
        if (has(news, 'songs')) r.set('songs', news.songs.join(' '));
        if (has(news, 'gone')) r.set('removed', news.gone ? 'yes' : 'no');
        if (has(news, 'open')) r.set('open', news.open ? 'yes' : 'no'); // on the page of who made it (people.js)
      }
      if (song && typeof names[id] === 'string') r.set('name', names[id].slice(0, 400));
      if (has(news, 'star')) flag('star', news.star);
      if (has(news, 'nope')) flag('thumbs_down', news.nope);
      if (song && has(news, 'gone')) flag('removed', news.gone);
      if (has(news, 'grade')) r.set('grade', news.grade ? String(news.grade) : 'none');
      if (has(news, 'moods')) r.set('moods', news.moods.join(', ') || 'none');
      if (has(news, 'video')) r.set('video', JSON.stringify(news.video));
      if (has(news, 'split')) r.set('split', news.split ? JSON.stringify({ v: news.split.v, songs: news.split.songs.map((s) => ({ t: s.t, title: s.title })) }) : 'null');
      if (has(news, 'follow')) flag('follow', news.follow);
      if (has(news, 'pages')) r.set('pages', news.pages.join('\n'));
      app.save(r);
      const h = new Record(app.findCollectionByNameOrId('history'));
      h.set('user', user.id); h.set('about', (kind !== 'bands' && r.getString('name')) || id); h.set('what', JSON.stringify(news));
      app.save(h);
    }
  });
}

const count = (n) => (n === undefined || n === null ? 0 : n === Math.floor(n) && n >= 0 && n < 1e6 ? n : NaN);
// Every device sends its own totals, so sending twice changes nothing and a count never goes down.
function savePlays(user, device, plays, names) {
  if (!DEVICE.test(device || '')) throw new BadRequestError('no device');
  const list = Object.keys(plays || {}).map((id) => {
    const x = plays[id] || {}, r = [id, count(x.s), count(x.p), count(x.f), x.l];
    if (!NAME.songs.test(id) || r.slice(1, 4).some(isNaN) || !x.l || !day(x.l)) throw new BadRequestError('bad song');
    return r;
  });
  if (list.length > 6000) throw new BadRequestError('too much');
  $app.runInTransaction((app) => {
    for (const [id, s, p, f, l] of list) {
      let r = row(app, 'plays', 'user = {:u} && device = {:d} && song = {:id}', { u: user.id, d: device, id });
      if (!r) { r = new Record(app.findCollectionByNameOrId('plays')); r.set('user', user.id); r.set('device', device); r.set('song', id); }
      if (names && typeof names[id] === 'string') r.set('name', names[id].slice(0, 400));
      r.set('started', Math.max(s, r.getInt('started'))); r.set('played', Math.max(p, r.getInt('played'))); r.set('finished', Math.max(f, r.getInt('finished')));
      const at = new Date(l).toISOString(); if (at > r.getString('last')) r.set('last', at);
      app.save(r);
    }
  });
}
// Every play with its moment: [[song, when], ...]. The same one twice is one.
function saveListens(user, list, names) {
  if (!Array.isArray(list) || list.length > 3000) throw new BadRequestError('not a list');
  const late = Date.now() + 86400000, good = list.map((x) => {
    const at = Array.isArray(x) && day(x[1]) && x[1] ? new Date(x[1]) : null;
    if (!at || !NAME.songs.test(x[0]) || at.getTime() > late || at.getFullYear() < 2020) throw new BadRequestError('bad play');
    return [x[0], at.toISOString()];
  });
  $app.runInTransaction((app) => {
    for (const [song, at] of good) {
      if (row(app, 'listens', 'user = {:u} && at = {:at} && song = {:id}', { u: user.id, at, id: song })) continue;
      const r = new Record(app.findCollectionByNameOrId('listens'));
      r.set('user', user.id); r.set('song', song); r.set('at', at);
      if (names && typeof names[song] === 'string') r.set('name', names[song].slice(0, 400));
      app.save(r);
    }
  });
}
// The latest ones first, and how many there are.
const MOST = 3000;
function listens(user) {
  const list = $app.findRecordsByFilter('listens', 'user = {:u}', '-at', MOST, 0, { u: user.id }).map((r) => [r.getString('song'), r.getString('at')]);
  return { list, total: list.length < MOST ? list.length : $app.countRecords('listens', $dbx.exp('user = {:u}', { u: user.id })) };
}
// What the other devices counted. A device knows its own.
function otherPlays(user, device) {
  const out = {};
  for (const r of $app.findRecordsByFilter('plays', 'user = {:u} && device != {:d}', '', 0, 0, { u: user.id, d: device })) {
    const id = r.getString('song'), x = out[id] || (out[id] = { s: 0, p: 0, f: 0, l: '' });
    x.s += r.getInt('started'); x.p += r.getInt('played'); x.f += r.getInt('finished');
    if (r.getString('last') > x.l) x.l = r.getString('last');
  }
  return out;
}
// A new account starts with the admin's favorites. From then on they are its own.
function seed(app, user) {
  const who = admin(app);
  if (!who) return;
  for (const from of app.findRecordsByFilter('marks', "user = {:u} && star = 'yes'", '', 0, 0, { u: who.id })) {
    const r = new Record(app.findCollectionByNameOrId('marks'));
    r.set('user', user.id);
    for (const field of ['song', 'name', 'star', 'star_at']) r.set(field, from.getString(field));
    app.save(r);
  }
}
// What an account plays now. `now` is this server's clock, so every device counts from the same one.
const rowOf = (app, user) => app.findRecordsByFilter('playing', 'user = {:u}', '', 1, 0, { u: user.id })[0];
const told = (r, more) => ({ now: Date.now(), ...(r && { rev: r.getInt('rev'), at: r.getInt('at'), state: JSON.parse(r.getString('state') || 'null') }), ...more });
function playing(user) { return user.getString('sync') === 'off' ? { off: true, now: Date.now() } : told(rowOf($app, user)); }
// The state is checked field by field. `beat`: only the host saying where it is, and the last word it heard (rev).
// It does not count when something else was said since: a press on another device must not get lost.
function setPlaying(user, x) {
  if (user.getString('sync') === 'off') return { off: true, now: Date.now() };
  const NAME = /^[0-9a-z-]{1,40}$/, SONG = /^[0-9a-zA-Z_-]{6,20}$/, s = x.state || {}, text = (v, n) => String(v ?? '').slice(0, n), seconds = (v) => Math.max(0, Math.min(86400, Number(v) || 0));
  if (!NAME.test(s.by || '') || (s.host && !NAME.test(s.host)) || !SONG.test(s.song || '') || !Array.isArray(s.queue) || s.queue.length > 400 || s.queue.some((id) => !SONG.test(id))) throw new BadRequestError('not a player');
  const state = { by: s.by, host: s.host || '', device: text(s.device, 40), kind: text(s.kind, 20), song: s.song, list: text(s.list, 200), queue: s.queue, second: seconds(s.second), length: seconds(s.length), going: !!s.going, shuffle: text(s.shuffle, 4), repeat: text(s.repeat, 4), similar: !!s.similar, dice: !!s.dice };
  let answer;
  $app.runInTransaction((app) => {
    let r = rowOf(app, user); const was = r && JSON.parse(r.getString('state') || 'null');
    if (x.beat && was && r.getInt('rev') > (Number(x.rev) || 0)) { answer = told(r, { late: true }); return; }
    if (!r) { r = new Record(app.findCollectionByNameOrId('playing')); r.set('user', user.id); }
    r.set('state', state); r.set('rev', r.getInt('rev') + 1); r.set('at', Date.now()); app.save(r);
    answer = { now: Date.now(), rev: r.getInt('rev'), at: r.getInt('at') };
  });
  return answer;
}

// A story with a song or a band. What it said before stays in the row, so nothing written is lost by one wrong save.
function tell(about, text) {
  about = String(about || ''); text = String(text || '').trim();
  const kind = { 's/': 'songs', 'b/': 'bands' }[about.slice(0, 2)];
  if (!kind || !NAME[kind].test(about.slice(2))) throw new BadRequestError('not a song or a band');
  if (text.length > 20000) throw new BadRequestError('too long');
  let r = $app.findRecordsByFilter('stories', 'about = {:a}', '', 1, 0, { a: about })[0];
  if (!r) { if (!text) return null; r = new Record($app.findCollectionByNameOrId('stories')); r.set('about', about); }
  if (r.getString('text') && r.getString('text') !== text) r.set('before', r.getString('text'));
  if (!r.getString('text')) r.set('at', new Date().toISOString());
  r.set('text', text); $app.save(r);
  return text ? { text, at: r.getString('at') } : null;
}

module.exports = { tell, playing, setPlaying, seed, body, admin, wall, save, savePlays, otherPlays, saveListens, listens, DEVICE };
