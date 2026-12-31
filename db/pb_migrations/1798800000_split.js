/// <reference path="../pb_data/types.d.ts" />
// A video that is a whole album is split into its songs, and the colors of the site belong to the account.
migrate((app) => {
  const marks = app.findCollectionByNameOrId('marks'), users = app.findCollectionByNameOrId('users');
  marks.fields.add(new TextField({ name: 'split', max: 20000 })); app.save(marks);
  users.fields.add(new TextField({ name: 'colors', max: 40 })); app.save(users);
}, (app) => {
  const marks = app.findCollectionByNameOrId('marks'), users = app.findCollectionByNameOrId('users');
  marks.fields.removeByName('split'); app.save(marks);
  users.fields.removeByName('colors'); app.save(users);
});
