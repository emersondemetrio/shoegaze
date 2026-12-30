// What the routes share. PocketBase runs every route on its own, so each one asks for this file.
const day = (x) => x === '' || (typeof x === 'string' && x.length <= 30 && !isNaN(Date.parse(x)));
const url = (x) => typeof x === 'string' && x.length < 500 && /^https?:\/\/[^\s]+$/.test(x);
const host = (x) => (String(x).match(/^https:\/\/([a-z0-9.-]+)(\/|$)/i) || [])[1] || '';
const MOODS = ['hazy', 'colorful', 'dark', 'melancholic'];
const OK = {
  songs: { star: day, nope: day, gone: day, grade: (x) => x === Math.floor(x) && x >= 0 && x <= 10, moods: (x) => Array.isArray(x) && x.length < 5 && x.every((m) => MOODS.indexOf(m) >= 0),
    video: (x) => !!x && typeof x === 'object' && JSON.stringify(x).length < 800 && (x.on === undefined ? /^[\w-]{11}$/.test(x.v) && x.t >= 0
      : (x.on === 'soundcloud' || x.on === 'bandcamp') && url(x.link) && new RegExp('(^|\\.)' + x.on + '\\.com$', 'i').test(host(x.link))) },
  bands: { follow: day, pages: (x) => Array.isArray(x) && x.length <= 40 && x.every(url) },
};
const NAME = { songs: /^[0-9a-f]{10}$/, bands: /^[^\s]{1,200}$/ };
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

// The admin's stars, grades and the rest, as the site wants them. What was never said is left out.
function wall(app) {
  const out = { ready: false, songs: {}, bands: {} }, who = admin(app);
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
    out.songs[r.getString('song')] = x;
  }
  for (const r of app.findRecordsByFilter('bands', 'user = {:u}', '', 0, 0, { u: who.id })) {
    const x = {};
    if (r.getString('follow')) x.follow = when(r, 'follow');
    if (r.getString('pages')) x.pages = r.getString('pages').split('\n').filter(url);
    out.bands[r.getString('band')] = x;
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
  const list = [], names = x.names || {};
  for (const kind of ['songs', 'bands']) for (const id of Object.keys(x[kind] || {})) {
    const news = x[kind][id] || {};
    if (!NAME[kind].test(id)) throw new BadRequestError('not saved: ' + id.slice(0, 40));
    for (const field of Object.keys(news)) {
      if (!has(OK[kind], field) || !OK[kind][field](news[field])) throw new BadRequestError('not saved: ' + String(field).slice(0, 20) + ' of ' + id.slice(0, 40));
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
      const song = kind === 'songs', table = song ? 'marks' : 'bands', key = song ? 'song' : 'band';
      let r = row(app, table, 'user = {:u} && ' + key + ' = {:id}', { u: user.id, id });
      if (!r) { r = new Record(app.findCollectionByNameOrId(table)); r.set('user', user.id); r.set(key, id); }
      const flag = (field, value) => { r.set(field, value ? 'yes' : 'no'); if (field !== 'removed') r.set(field + '_at', value); };
      if (song && typeof names[id] === 'string') r.set('name', names[id].slice(0, 400));
      if (has(news, 'star')) flag('star', news.star);
      if (has(news, 'nope')) flag('thumbs_down', news.nope);
      if (has(news, 'gone')) flag('removed', news.gone);
      if (has(news, 'grade')) r.set('grade', news.grade ? String(news.grade) : 'none');
      if (has(news, 'moods')) r.set('moods', news.moods.join(', ') || 'none');
      if (has(news, 'video')) r.set('video', JSON.stringify(news.video));
      if (has(news, 'follow')) flag('follow', news.follow);
      if (has(news, 'pages')) r.set('pages', news.pages.join('\n'));
      app.save(r);
      const h = new Record(app.findCollectionByNameOrId('history'));
      h.set('user', user.id); h.set('about', (song && r.getString('name')) || id); h.set('what', JSON.stringify(news));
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
module.exports = { body, admin, wall, save, savePlays, otherPlays, DEVICE };
