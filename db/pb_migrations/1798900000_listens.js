/// <reference path="../pb_data/types.d.ts" />
// Every single play, with its moment. Before this only the last one of each song was kept, so those are the start of it.
migrate((app) => {
  const users = app.findCollectionByNameOrId('users'), mine = 'user = @request.auth.id';
  app.save(new Collection({
    type: 'base', name: 'listens', listRule: mine, viewRule: mine, createRule: null, updateRule: null, deleteRule: null,
    indexes: ['CREATE UNIQUE INDEX idx_listens_one ON listens (user, at, song)'],
    fields: [
      { type: 'relation', name: 'user', collectionId: users.id, maxSelect: 1, required: true, cascadeDelete: true },
      { type: 'text', name: 'song', max: 10, required: true }, { type: 'text', name: 'name', max: 400, presentable: true }, { type: 'text', name: 'at', max: 30, required: true },
    ],
  }));
  const listens = app.findCollectionByNameOrId('listens');
  for (const p of app.findRecordsByFilter('plays', 'played > 0', '', 0, 0)) {
    if (!p.getString('last')) continue;
    const r = new Record(listens);
    for (const field of ['user', 'song', 'name']) r.set(field, p.getString(field));
    r.set('at', p.getString('last'));
    try { app.save(r); } catch (error) { /* two devices, the same moment */ }
  }
}, (app) => { app.delete(app.findCollectionByNameOrId('listens')); });
