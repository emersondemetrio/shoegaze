/// <reference path="../pb_data/types.d.ts" />
// A name is chosen once. users.named: 'yes' when the person chose it on the site. One that was set for them in the dashboard, or before this, they can still change once.
migrate((app) => {
  const users = app.findCollectionByNameOrId('users');
  users.fields.add(new TextField({ name: 'named', max: 3 })); app.save(users);
}, (app) => {
  const users = app.findCollectionByNameOrId('users');
  users.fields.removeByName('named'); app.save(users);
});
