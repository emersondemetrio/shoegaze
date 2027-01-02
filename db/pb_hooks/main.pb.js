/// <reference path="../pb_data/types.d.ts" />
// The routes the site uses. Signing in itself is PocketBase's own: POST /api/collections/users/auth-with-password

// Everybody may see the admin's stars and grades. They are the site's.
routerAdd('GET', '/api/shoegaze/wall', (e) => {
  const { wall } = require(`${__hooks}/lib.js`);
  e.response.header().set('Cache-Control', 'no-store');
  return e.json(200, wall($app));
});
// Only the admin changes them.
routerAdd('POST', '/api/shoegaze/wall', (e) => {
  const { body, save, wall } = require(`${__hooks}/lib.js`);
  if (e.auth.getString('role') !== 'admin') throw new ForbiddenError('only the admin');
  save(e.auth, body(e));
  return e.json(200, wall($app));
}, $apis.requireAuth('users'), $apis.bodyLimit(2000000));
// A story with a song or a band.
routerAdd('POST', '/api/shoegaze/story', (e) => {
  if (e.auth.getString('role') !== 'admin') throw new ForbiddenError('only the admin');
  const { body, tell } = require(`${__hooks}/lib.js`), x = body(e);
  return e.json(200, { story: tell(x.about, x.text) });
}, $apis.requireAuth('users'), $apis.bodyLimit(100000));
// Adding songs from YouTube (add.js): look at a link, add what is left of it, what was added, and take one link back.
routerAdd('POST', '/api/shoegaze/look', (e) => {
  if (e.auth.getString('role') !== 'admin') throw new ForbiddenError('only the admin');
  return e.json(200, require(`${__hooks}/add.js`).look(require(`${__hooks}/lib.js`).body(e)));
}, $apis.requireAuth('users'), $apis.bodyLimit(1000));
routerAdd('POST', '/api/shoegaze/add', (e) => {
  if (e.auth.getString('role') !== 'admin') throw new ForbiddenError('only the admin');
  return e.json(200, require(`${__hooks}/add.js`).add(e.auth, require(`${__hooks}/lib.js`).body(e)));
}, $apis.requireAuth('users'), $apis.bodyLimit(4000000));
routerAdd('POST', '/api/shoegaze/added', (e) => {
  if (e.auth.getString('role') !== 'admin') throw new ForbiddenError('only the admin');
  const { takeBack, batches } = require(`${__hooks}/add.js`), x = require(`${__hooks}/lib.js`).body(e);
  if (x.takeBack) takeBack(e.auth, x.takeBack);
  return e.json(200, { list: batches($app) });
}, $apis.requireAuth('users'), $apis.bodyLimit(1000));
cronAdd('shoegaze_lengths', '*/10 * * * *', () => { require(`${__hooks}/add.js`).lengths(); });
// Everybody has their own stars, grades and playlists. For the admin they are the same as the site's.
routerAdd('GET', '/api/shoegaze/mine', (e) => {
  const { wall } = require(`${__hooks}/lib.js`);
  e.response.header().set('Cache-Control', 'no-store');
  return e.json(200, wall($app, e.auth));
}, $apis.requireAuth('users'));
routerAdd('POST', '/api/shoegaze/mine', (e) => {
  const { body, save, wall } = require(`${__hooks}/lib.js`);
  save(e.auth, body(e));
  return e.json(200, wall($app, e.auth));
}, $apis.requireAuth('users'), $apis.bodyLimit(2000000));
// The colors somebody picked, for all their devices.
routerAdd('POST', '/api/shoegaze/colors', (e) => {
  const { body } = require(`${__hooks}/lib.js`), name = String(body(e).name || '');
  if (!/^[a-z ]{1,40}$/.test(name)) throw new BadRequestError('not a color');
  e.auth.set('colors', name); $app.save(e.auth);
  return e.json(200, { ok: true });
}, $apis.requireAuth('users'), $apis.bodyLimit(1000));
// Whether the video is shown in place of the cover, for all their devices.
routerAdd('POST', '/api/shoegaze/video', (e) => {
  const { body } = require(`${__hooks}/lib.js`), on = body(e).on;
  if (on !== true && on !== false) throw new BadRequestError('on or off');
  e.auth.set('video', on ? 'on' : 'off'); $app.save(e.auth);
  return e.json(200, { ok: true });
}, $apis.requireAuth('users'), $apis.bodyLimit(1000));
// Sync Players (src/lib/sync.svelte.js). One device makes the sound, the host. Any device writes what plays, and all of them hear about it (PocketBase's realtime, collection "playing").
routerAdd('GET', '/api/shoegaze/playing', (e) => {
  e.response.header().set('Cache-Control', 'no-store');
  return e.json(200, require(`${__hooks}/lib.js`).playing(e.auth));
}, $apis.requireAuth('users'));
routerAdd('POST', '/api/shoegaze/playing', (e) => {
  const { body, setPlaying } = require(`${__hooks}/lib.js`);
  return e.json(200, setPlaying(e.auth, body(e)));
}, $apis.requireAuth('users'), $apis.bodyLimit(20000));
// Whether all the devices of somebody play together. Off forgets what plays.
routerAdd('POST', '/api/shoegaze/sync', (e) => {
  const { body } = require(`${__hooks}/lib.js`), on = body(e).on;
  if (on !== true && on !== false) throw new BadRequestError('on or off');
  e.auth.set('sync', on ? 'on' : 'off'); $app.save(e.auth);
  if (!on) for (const r of $app.findRecordsByFilter('playing', 'user = {:u}', '', 1, 0, { u: e.auth.id })) $app.delete(r);
  return e.json(200, { ok: true });
}, $apis.requireAuth('users'), $apis.bodyLimit(1000));
// Whether the time bar changes with the colors, for all their devices.
routerAdd('POST', '/api/shoegaze/lights', (e) => {
  const { body } = require(`${__hooks}/lib.js`), on = body(e).on;
  if (on !== true && on !== false) throw new BadRequestError('on or off');
  e.auth.set('lights', on ? 'on' : 'off'); $app.save(e.auth);
  return e.json(200, { ok: true });
}, $apis.requireAuth('users'), $apis.bodyLimit(1000));
// The page of a person (people.js): your own name on it, what everybody sees there, and the admin's way to hide one.
routerAdd('POST', '/api/shoegaze/me', (e) => e.json(200, require(`${__hooks}/people.js`).settle(e.auth, require(`${__hooks}/lib.js`).body(e))), $apis.requireAuth('users'), $apis.bodyLimit(1000));
routerAdd('POST', '/api/shoegaze/person', (e) => {
  e.response.header().set('Cache-Control', 'no-store');
  return e.json(200, require(`${__hooks}/people.js`).person(e.auth, require(`${__hooks}/lib.js`).body(e).name));
}, $apis.bodyLimit(1000));
routerAdd('POST', '/api/shoegaze/hide', (e) => {
  if (e.auth.getString('role') !== 'admin') throw new ForbiddenError('only the admin');
  const x = require(`${__hooks}/lib.js`).body(e);
  require(`${__hooks}/people.js`).hide(x.name, x.hidden === true);
  return e.json(200, { ok: true });
}, $apis.requireAuth('users'), $apis.bodyLimit(1000));
// Sign up. The site signs in with the same email and password right after.
routerAdd('POST', '/api/shoegaze/join', (e) => {
  const { body, seed } = require(`${__hooks}/lib.js`), x = body(e);
  const email = String(x.email || '').trim(), password = String(x.password || '');
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestError('that is not an email');
  if (password.length < 8 || password.length > 70) throw new BadRequestError('use 8 to 70 characters');
  let there = true;
  try { $app.findAuthRecordByEmail('users', email); } catch (error) { there = false; }
  if (there) throw new ApiError(409, 'this email has an account. sign in', {});
  $app.runInTransaction((app) => {
    const user = new Record(app.findCollectionByNameOrId('users'));
    user.setEmail(email); user.setPassword(password);
    app.save(user);
    seed(app, user);
  });
  return e.json(200, { ok: true });
}, $apis.bodyLimit(5000));
// Deletes an account and everything it said. Not the admin's: the site is made of that.
routerAdd('POST', '/api/shoegaze/leave', (e) => {
  const { body } = require(`${__hooks}/lib.js`), x = body(e);
  if (e.auth.getString('role') === 'admin') throw new ForbiddenError('not the admin');
  if (!e.auth.validatePassword(String(x.password || ''))) throw new BadRequestError('the password is wrong');
  $app.delete(e.auth);
  return e.json(200, { ok: true });
}, $apis.requireAuth('users'), $apis.bodyLimit(5000));
// Plays belong to whoever is signed in.
routerAdd('POST', '/api/shoegaze/plays', (e) => {
  const { body, savePlays, otherPlays } = require(`${__hooks}/lib.js`), x = body(e);
  savePlays(e.auth, x.device, x.plays, x.names);
  return e.json(200, { others: otherPlays(e.auth, x.device) });
}, $apis.requireAuth('users'), $apis.bodyLimit(2000000));
// Every play, with its moment. What is sent is saved, and the answer is the history.
routerAdd('POST', '/api/shoegaze/listens', (e) => {
  const { body, saveListens, listens } = require(`${__hooks}/lib.js`), x = body(e);
  if (x.list) saveListens(e.auth, x.list, x.names);
  return e.json(200, listens(e.auth));
}, $apis.requireAuth('users'), $apis.bodyLimit(2000000));
// A new password signs out every device.
routerAdd('POST', '/api/shoegaze/password', (e) => {
  const { body } = require(`${__hooks}/lib.js`), x = body(e);
  if (!e.auth.validatePassword(String(x.old || ''))) throw new BadRequestError('the current password is wrong');
  if (String(x.password || '').length < 10) throw new BadRequestError('use at least 10 characters');
  $app.runInTransaction((app) => {
    e.auth.setPassword(String(x.password));
    app.save(e.auth);
    // One password: the admin's is the dashboard's too.
    if (e.auth.get('role') !== 'admin') return;
    let boss;
    try { boss = app.findAuthRecordByEmail('_superusers', e.auth.email()); } catch { return; }
    boss.setPassword(String(x.password));
    app.save(boss);
  });
  return e.json(200, { ok: true });
}, $apis.requireAuth('users'), $apis.bodyLimit(5000));
routerAdd('POST', '/api/shoegaze/signout', (e) => {
  e.auth.refreshTokenKey();
  $app.save(e.auth);
  return e.json(200, { ok: true });
}, $apis.requireAuth('users'));

// Makes the admin, once. Only the browser that owned the play counts on the old server has the key for it. Its plays come along.
routerAdd('POST', '/api/shoegaze/setup', (e) => {
  const { body, admin, savePlays, DEVICE } = require(`${__hooks}/lib.js`), x = body(e);
  if (admin($app)) throw new ApiError(409, 'there is an admin already', {});
  const email = String(x.email || '').trim(), password = String(x.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestError('that is not an email');
  if (password.length < 10) throw new BadRequestError('use at least 10 characters');
  if (!/^[0-9a-f]{48}$/.test(x.key || '') || !DEVICE.test(x.device || '')) throw new ForbiddenError('not from this browser');
  const old = $http.send({ url: $os.getenv('OLD_SERVER') + '/api/plays', method: 'POST', body: JSON.stringify({ device: x.device }), headers: { 'content-type': 'application/json', authorization: 'Bearer ' + x.key }, timeout: 10 });
  if (old.statusCode !== 200) throw new ForbiddenError('not from this browser');
  const before = JSON.parse(toString(old.body)).others || {};
  let user;
  $app.runInTransaction((app) => {
    user = new Record(app.findCollectionByNameOrId('users'));
    user.setEmail(email); user.setPassword(password); user.setVerified(true);
    user.set('name', String(x.name || '').slice(0, 60)); user.set('role', 'admin'); user.set('stars', 'yes');
    app.save(user);
    const boss = new Record(app.findCollectionByNameOrId('_superusers'));
    boss.setEmail(email); boss.setPassword(password);
    app.save(boss);
  });
  savePlays(user, '00000000-0000-4000-8000-000000000000', before, x.names);
  return e.json(200, { ok: true });
}, $apis.bodyLimit(500000));
