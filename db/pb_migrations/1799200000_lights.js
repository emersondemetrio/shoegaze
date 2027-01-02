/// <reference path="../pb_data/types.d.ts" />
// Whether the time bar changes with the colors belongs to the account: 'on', 'off', or nothing yet.
migrate((app) => {
  const users = app.findCollectionByNameOrId('users');
  users.fields.add(new TextField({ name: 'lights', max: 3 })); app.save(users);
}, (app) => {
  const users = app.findCollectionByNameOrId('users');
  users.fields.removeByName('lights'); app.save(users);
});
