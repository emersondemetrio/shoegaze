/// <reference path="../pb_data/types.d.ts" />
// Sync Players. What an account plays now, one row for each: every device of yours sees it, and nobody else.
// rev goes up with every change, at is the moment of the last word, in the clock of this server.
// Whether somebody wants that belongs to the account: 'on', 'off', or nothing yet, which is on.
migrate((app) => {
  const users = app.findCollectionByNameOrId('users'), mine = 'user = @request.auth.id';
  app.save(new Collection({
    type: 'base', name: 'playing', listRule: mine, viewRule: mine, createRule: null, updateRule: null, deleteRule: null,
    indexes: ['CREATE UNIQUE INDEX idx_playing_one ON playing (user)'],
    fields: [
      { type: 'relation', name: 'user', collectionId: users.id, maxSelect: 1, required: true, cascadeDelete: true },
      { type: 'json', name: 'state', maxSize: 20000 }, { type: 'number', name: 'rev' }, { type: 'number', name: 'at' },
    ],
  }));
  users.fields.add(new TextField({ name: 'sync', max: 3 })); app.save(users);
}, (app) => {
  app.delete(app.findCollectionByNameOrId('playing'));
  const users = app.findCollectionByNameOrId('users');
  users.fields.removeByName('sync'); app.save(users);
});
