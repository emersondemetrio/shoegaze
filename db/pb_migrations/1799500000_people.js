/// <reference path="../pb_data/types.d.ts" />
// People have a page of their own, if they want one (/@name). Everything is private until they open it.
//   users.handle   the name in the address. Nothing: no page.
//   users.stars    'yes': the favorites are on the page.
//   users.hidden   'yes': the admin took the page away.
//   playlists.open 'yes': the playlist is on the page.
migrate((app) => {
  const users = app.findCollectionByNameOrId('users');
  users.fields.add(new TextField({ name: 'handle', max: 20 })); users.fields.add(new TextField({ name: 'stars', max: 3 })); users.fields.add(new TextField({ name: 'hidden', max: 3 }));
  users.addIndex('idx_users_handle', true, 'handle', "handle != ''");
  app.save(users);
  const lists = app.findCollectionByNameOrId('playlists');
  lists.fields.add(new TextField({ name: 'open', max: 3 })); app.save(lists);
}, (app) => {
  const users = app.findCollectionByNameOrId('users');
  users.removeIndex('idx_users_handle'); for (const x of ['handle', 'stars', 'hidden']) users.fields.removeByName(x); app.save(users);
  const lists = app.findCollectionByNameOrId('playlists'); lists.fields.removeByName('open'); app.save(lists);
});
