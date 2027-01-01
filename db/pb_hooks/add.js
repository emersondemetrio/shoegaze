// Adding songs from YouTube. Only the admin's routes use this.
const ID = /^[\w-]{11}$/, LIST = /^[\w-]{12,64}$/, SONG = /^[0-9a-f]{10}$/, NAME = /^[0-9a-z]{4,12}$/;
const short = (x, max) => typeof x === 'string' && x.trim().length > 0 && x.length <= max;
const whole = (x) => typeof x === 'number' && x === Math.floor(x) && x >= 0 && x < 1e6;

function read(path) { try { return $http.send({ url: ($os.getenv('YOUTUBE') || 'http://shoegaze-youtube:8080') + path, method: 'GET', timeout: 175 }).json; } catch (error) { return null; } }
// What a link leads to, as YouTube has it. youtube/server.py reads it. The page makes songs out of it (src/lib/add.js).
// list: every video of a playlist, short. For a mix also the video it starts with. videos: up to 5 of them, with descriptions and comments.
function look(x) {
  let path;
  if (x.list) { if (!LIST.test(x.list)) throw new BadRequestError('not a playlist'); path = '/list?id=' + x.list + (ID.test(x.video || '') ? '&v=' + x.video : ''); }
  else { if (!Array.isArray(x.videos) || !x.videos.length || x.videos.length > 5 || !x.videos.every((v) => ID.test(v))) throw new BadRequestError('not a video'); path = '/videos?ids=' + x.videos.join(','); }
  const r = read(path);
  if (!r) throw new ApiError(502, 'the part that reads YouTube does not answer', {});
  if (r.said) throw new BadRequestError(r.said);
  return r;
}

// Saves what the admin left on the page: songs and playlists, all of it or nothing.
function add(user, x) {
  const { save } = require(`${__hooks}/lib.js`), rows = x.rows, lists = x.lists || [];
  if (!Array.isArray(rows) || !rows.length || rows.length > 6000 || !Array.isArray(lists) || lists.length > 400) throw new BadRequestError('nothing to add');
  for (const r of rows) if (!r || !SONG.test(r.song) || !short(r.artist, 200) || !short(r.title, 200) || (r.album && !short(r.album, 200)) || !ID.test(r.v) || !whole(r.t) || (r.e && (!whole(r.e) || r.e <= r.t))) throw new BadRequestError('not added: ' + String((r || {}).title).slice(0, 60));
  for (const l of lists) if (!l || !NAME.test(l.id) || !short(l.name, 100) || !Array.isArray(l.songs) || l.songs.length > 1000 || !l.songs.every((id) => SONG.test(id))) throw new BadRequestError('not added: ' + String((l || {}).name).slice(0, 60));
  const shown = showing($app), at = new Date().toISOString(), batch = $security.randomString(20);
  // The same video at the same second is there already. It stays as it is.
  $app.runInTransaction((app) => {
    for (const r of rows) {
      let y;
      try { y = app.findFirstRecordByFilter('added', 'song = {:s} && v = {:v} && t = {:t}', { s: r.song, v: r.v, t: r.t }); if (shown(y)) continue; } catch (error) { y = new Record(app.findCollectionByNameOrId('added')); }
      for (const k of ['song', 'artist', 'title', 'album', 'v', 't', 'e']) y.set(k, typeof r[k] === 'string' ? r[k].trim() : r[k] || (k === 'album' ? '' : 0));
      y.set('batch', batch); y.set('batch_name', String(x.name || '').slice(0, 200)); y.set('lists', lists.map((l) => l.id).join(' ').slice(0, 2000)); y.set('at', at);
      app.save(y);
    }
  });
  // A song that was taken out before comes back: it was added again, on purpose.
  const songs = {};
  for (const r of rows) { try { $app.findFirstRecordByFilter('marks', "user = {:u} && song = {:s} && removed = 'yes'", { u: user.id, s: r.song }); songs[r.song] = { gone: '' }; } catch (error) { /* never taken out */ } }
  const made = {};
  for (const l of lists) made[l.id] = { name: l.name, songs: l.songs.filter((id, i) => l.songs.indexOf(id) === i) };
  save(user, { songs, lists: made });
  return { batch };
}
// A song that goes on to the end of its video, and nobody knew where that is. Asked again for a few days (the cron in main.pb.js).
function lengths() {
  const rows = $app.findRecordsByFilter('added', 'e = 0 && at > {:since}', 'at', 200, 0, { since: new Date(Date.now() - 3 * 86400000).toISOString() });
  const ids = rows.map((r) => r.getString('v')).filter((v, i, all) => all.indexOf(v) === i).slice(0, 5);
  const found = ids.length && (read('/lengths?ids=' + ids.join(',')) || {}).lengths;
  if (found) for (const r of rows) { const end = found[r.getString('v')]; if (end > r.getInt('t')) { r.set('e', end); $app.save(r); } }
}
// A song goes with the playlist it came with: when that one is deleted, nobody sees the song. It stays in the table, so bringing the playlist back brings it back.
// It stays on the site when it is starred or graded, or in another playlist.
function showing(app) {
  const who = require(`${__hooks}/lib.js`).admin(app), lists = {}, kept = {};
  if (who) {
    for (const r of app.findRecordsByFilter('playlists', 'user = {:u}', '', 0, 0, { u: who.id })) {
      const x = lists[r.getString('list')] = { gone: r.getString('removed') === 'yes', songs: {} };
      for (const id of r.getString('songs').split(/\s+/)) { x.songs[id] = true; if (!x.gone) kept[id] = true; }
    }
    for (const r of app.findRecordsByFilter('marks', 'user = {:u}', '', 0, 0, { u: who.id })) if (r.getString('star') === 'yes' || Number(r.getString('grade')) > 0) kept[r.getString('song')] = true;
  }
  return (r) => { const song = r.getString('song'); return !!kept[song] || !r.getString('lists').split(' ').some((id) => lists[id] && lists[id].gone && lists[id].songs[song]); };
}
// Every song that was added, small: [song, band, title, album, video, from, to, the playlists it came with].
const added = (app) => app.findRecordsByFilter('added', "id != ''", 'at', 0, 0).filter(showing(app)).map((r) => [r.getString('song'), r.getString('artist'), r.getString('title'), r.getString('album'), r.getString('v'), r.getInt('t'), r.getInt('e'), ...(r.getString('lists') ? [r.getString('lists')] : [])]);
// What came with each link, the latest first.
function batches(app) {
  const all = {};
  for (const r of app.findRecordsByFilter('added', "id != ''", '-at', 0, 0).filter(showing(app))) { const b = r.getString('batch'), y = all[b] || (all[b] = { batch: b, name: r.getString('batch_name') || r.getString('title'), at: r.getString('at'), songs: 0 }); y.songs++; }
  return Object.keys(all).map((b) => all[b]);
}
// Takes back one link: its songs and the playlists it made. A song that was here before, or came with another link too, stays.
function takeBack(user, batch) {
  if (!short(batch, 40)) throw new BadRequestError('which one');
  const rows = $app.findRecordsByFilter('added', 'batch = {:b}', '', 0, 0, { b: batch });
  if (!rows.length) throw new BadRequestError('that is gone already');
  const lists = {};
  for (const id of rows[0].getString('lists').split(' ').filter((n) => NAME.test(n))) lists[id] = { gone: true };
  $app.runInTransaction((app) => { for (const r of rows) app.delete(r); });
  require(`${__hooks}/lib.js`).save(user, { lists });
  return { ok: true };
}
module.exports = { look, add, added, batches, takeBack, lengths };
