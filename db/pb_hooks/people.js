// The page of a person (/@name). It says a name, and the playlists and favorites that were opened. Never an email, a play or a grade.
const HANDLE = /^[a-z0-9][a-z0-9_-]{1,18}[a-z0-9]$/;
// Nobody else can pass for the site or for who made it.
const KEPT = ['admin', 'administrator', 'shoegaze', 'shoegazeio', 'shoegaze-io', 'shoegaze_io', 'official', 'support', 'moderator', 'emerson', 'emersondemetrio',
  // /name works without the @ too, so the pages of the site keep their names.
  'about', 'account', 'add', 'all', 'api', 'art', 'assets', 'bands', 'best', 'card', 'colorful', 'compilations', 'dark', 'data', 'editorial', 'favorites', 'hazy', 'history', 'home', 'index', 'just-added', 'library', 'like', 'login', 'melancholic', 'moods', 'most-played', 'never-finished', 'playlists', 'records', 'renegade', 'search', 'settings', 'signin', 'signup', 'songs', 'stories', 'sync', 'to-find', 'yolo'];
const SONG = /^[0-9a-f]{10}$/;
const boss = (user) => !!user && user.getString('role') === 'admin';
function named(app, handle) {
  if (!HANDLE.test(handle)) return null;
  try { return app.findFirstRecordByFilter('users', 'handle = {:h}', { h: handle }); } catch (error) { return null; }
}
const clean = (x) => String(x || '').trim().replace(/^@/, '').toLowerCase();

// Your name, and whether your favorites are on your page. An empty name takes the page down.
function settle(user, x) {
  if (x.name !== undefined) {
    const handle = clean(x.name);
    if (handle) {
      if (!HANDLE.test(handle)) throw new BadRequestError('use 3 to 20 letters and numbers');
      const there = named($app, handle);
      if ((there && there.id !== user.id) || (!boss(user) && KEPT.indexOf(handle) >= 0)) throw new ApiError(409, 'somebody has this name', {});
    }
    user.set('handle', handle);
  }
  if (x.stars !== undefined) {
    if (x.stars !== true && x.stars !== false) throw new BadRequestError('yes or no');
    user.set('stars', x.stars ? 'yes' : '');
  }
  $app.save(user);
  return { name: user.getString('handle'), stars: user.getString('stars') === 'yes' };
}

// What everybody may see. The admin has the same locks. The playlists are on the site either way, and the first ones are not in the database, so the site adds those (people.svelte.js).
function person(who, name) {
  const user = named($app, clean(name)), hidden = !!user && user.getString('hidden') === 'yes';
  if (!user || (hidden && !boss(who) && !(who && who.id === user.id))) throw new NotFoundError('nobody has this name');
  const lists = [];
  for (const r of $app.findRecordsByFilter('playlists', 'user = {:u}', '', 0, 0, { u: user.id })) {
    if (r.getString('removed') === 'yes' || r.getString('open') !== 'yes') continue;
    lists.push({ id: r.getString('list'), name: r.getString('name'), songs: r.getString('songs').split(/\s+/).filter((id) => SONG.test(id)), at: r.getString('created') });
  }
  lists.sort((a, b) => (a.at < b.at ? 1 : -1));
  let stars = null;
  if (user.getString('stars') === 'yes') {
    stars = $app.findRecordsByFilter('marks', "user = {:u} && star = 'yes'", '', 0, 0, { u: user.id }).map((r) => [r.getString('song'), r.getString('star_at')]);
    stars.sort((a, b) => (a[1] < b[1] ? 1 : -1)); stars = stars.map((x) => x[0]);
  }
  return { name: user.getString('handle'), admin: boss(user), lists, stars, ...(hidden && { hidden }) };
}

// The admin takes a page away, or gives it back.
function hide(name, hidden) {
  const user = named($app, clean(name));
  if (!user || boss(user)) throw new NotFoundError('nobody has this name');
  user.set('hidden', hidden ? 'yes' : ''); $app.save(user);
}

module.exports = { settle, person, hide };
