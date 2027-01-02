/// <reference path="../pb_data/types.d.ts" />
// The video in place of the cover belongs to the account: 'on', 'off', or nothing yet.
migrate((app) => {
  const users = app.findCollectionByNameOrId('users');
  users.fields.add(new TextField({ name: 'video', max: 3 })); app.save(users);
}, (app) => {
  const users = app.findCollectionByNameOrId('users');
  users.fields.removeByName('video'); app.save(users);
});
