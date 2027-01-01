// Adding songs from YouTube. Only the admin's routes use this. The key is in the settings of the server (YOUTUBE_KEY), never here.
const ID = /^[\w-]{11}$/, LIST = /^[\w-]{12,64}$/, SONG = /^[0-9a-f]{10}$/, NAME = /^[0-9a-z]{4,12}$/;
const short = (x, max) => typeof x === 'string' && x.trim().length > 0 && x.length <= max;
const whole = (x) => typeof x === 'number' && x === Math.floor(x) && x >= 0 && x < 1e6;
const MOST = 500; // videos of one playlist

function ask(path, params) {
  const key = $os.getenv('YOUTUBE_KEY');
  if (!key) throw new ApiError(503, 'the server has no YouTube key yet', {});
  const query = Object.keys(params).map((k) => k + '=' + encodeURIComponent(params[k])).join('&');
  let r;
  try { r = $http.send({ url: ($os.getenv('YOUTUBE_API') || 'https://www.googleapis.com/youtube/v3') + '/' + path + '?' + query, method: 'GET', headers: { 'X-goog-api-key': key }, timeout: 20 }); } catch (error) { throw new ApiError(502, 'YouTube did not answer. try again', {}); }
  const x = JSON.parse(toString(r.body) || '{}');
  if (r.statusCode === 200) return x;
  const why = ((((x.error || {}).errors || [])[0]) || {}).reason || '';
  if (why === 'quotaExceeded') throw new ApiError(503, 'YouTube answers no more today. try again tomorrow', {});
  if (path === 'commentThreads') return {};
  if (r.statusCode === 404) throw new BadRequestError('that playlist is private, or gone');
  console.log('youtube', path, r.statusCode, why);
  throw new ApiError(502, 'YouTube said no: ' + (why || r.statusCode), {});
}
const long = (iso) => { const m = String(iso).match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/) || []; return (Number(m[1]) || 0) * 86400 + (Number(m[2]) || 0) * 3600 + (Number(m[3]) || 0) * 60 + (Number(m[4]) || 0); };
const times = (text) => (String(text).match(/\d{1,3}:[0-5]\d/g) || []).length;

// What a link leads to, as YouTube has it. The page makes songs out of it (src/lib/add.js).
function look(x) {
  let ids = [], name = '';
  if (x.list) {
    if (!LIST.test(x.list)) throw new BadRequestError('not a playlist');
    name = (((ask('playlists', { part: 'snippet', id: x.list }).items || [])[0] || {}).snippet || {}).title || '';
    let page = '';
    do {
      const r = ask('playlistItems', Object.assign({ part: 'contentDetails', playlistId: x.list, maxResults: 50 }, page ? { pageToken: page } : {}));
      for (const i of r.items || []) ids.push(i.contentDetails.videoId);
      page = r.nextPageToken;
    } while (page && ids.length < MOST);
    ids = ids.filter((id, i) => ID.test(id) && ids.indexOf(id) === i).slice(0, MOST);
  } else { if (!ID.test(x.video || '')) throw new BadRequestError('not a video'); ids = [x.video]; }
  const videos = [];
  for (let i = 0; i < ids.length; i += 50) for (const v of ask('videos', { part: 'snippet,contentDetails,status', id: ids.slice(i, i + 50).join(','), maxResults: 50 }).items || []) {
    videos.push({ v: v.id, title: v.snippet.title, by: v.snippet.channelTitle, text: v.snippet.description || '', len: long(v.contentDetails.duration), embed: v.status.embeddable !== false, comments: [] });
  }
  if (!videos.length) throw new BadRequestError(x.list ? 'there is nothing in that playlist' : 'that video is private, or gone');
  // A long video without times: somebody may have written them in a comment.
  for (const v of videos.filter((y) => y.len > 720 && times(y.text) < 3).slice(0, 40)) {
    v.comments = (ask('commentThreads', { part: 'snippet', videoId: v.v, order: 'relevance', maxResults: 30, textFormat: 'plainText' }).items || []).map((c) => c.snippet.topLevelComment.snippet.textDisplay || '').filter((t) => times(t) > 2).slice(0, 5);
  }
  return { name, videos, gone: ids.length - videos.length };
}

// Saves what the admin left on the page: songs and playlists, all of it or nothing.
function add(user, x) {
  const { save } = require(`${__hooks}/lib.js`), rows = x.rows, lists = x.lists || [];
  if (!Array.isArray(rows) || !rows.length || rows.length > 6000 || !Array.isArray(lists) || lists.length > 400) throw new BadRequestError('nothing to add');
  for (const r of rows) if (!r || !SONG.test(r.song) || !short(r.artist, 200) || !short(r.title, 200) || (r.album && !short(r.album, 200)) || !ID.test(r.v) || !whole(r.t) || (r.e && (!whole(r.e) || r.e <= r.t))) throw new BadRequestError('not added: ' + String((r || {}).title).slice(0, 60));
  for (const l of lists) if (!l || !NAME.test(l.id) || !short(l.name, 100) || !Array.isArray(l.songs) || l.songs.length > 1000 || !l.songs.every((id) => SONG.test(id))) throw new BadRequestError('not added: ' + String((l || {}).name).slice(0, 60));
  const at = new Date().toISOString(), batch = $security.randomString(20);
  // The same video at the same second is there already. It stays as it is.
  $app.runInTransaction((app) => {
    for (const r of rows) {
      try { app.findFirstRecordByFilter('added', 'song = {:s} && v = {:v} && t = {:t}', { s: r.song, v: r.v, t: r.t }); continue; } catch (error) { /* new */ }
      const y = new Record(app.findCollectionByNameOrId('added'));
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
// Every song that was added, small: [song, band, title, album, video, from, to].
const added = (app) => app.findRecordsByFilter('added', "id != ''", 'at', 0, 0).map((r) => [r.getString('song'), r.getString('artist'), r.getString('title'), r.getString('album'), r.getString('v'), r.getInt('t'), r.getInt('e')]);
// What came with each link, the latest first.
function batches(app) {
  const all = {};
  for (const r of app.findRecordsByFilter('added', "id != ''", '-at', 0, 0)) { const b = r.getString('batch'), y = all[b] || (all[b] = { batch: b, name: r.getString('batch_name') || r.getString('title'), at: r.getString('at'), songs: 0 }); y.songs++; }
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
module.exports = { look, add, added, batches, takeBack };
