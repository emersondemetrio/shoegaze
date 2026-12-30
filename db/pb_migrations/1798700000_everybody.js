/// <reference path="../pb_data/types.d.ts" />
// Anybody can sign up (POST /api/shoegaze/join), and everybody has playlists.
migrate((app) => {
  const users = app.findCollectionByNameOrId('users'), mine = 'user = @request.auth.id';
  app.save(new Collection({
    type: 'base', name: 'playlists', listRule: mine, viewRule: mine, createRule: null, updateRule: null, deleteRule: null,
    indexes: ['CREATE UNIQUE INDEX idx_playlists_one ON playlists (user, list)'],
    fields: [
      { type: 'relation', name: 'user', collectionId: users.id, maxSelect: 1, required: true, cascadeDelete: true },
      { type: 'text', name: 'list', max: 12, required: true }, { type: 'text', name: 'name', max: 100, presentable: true },
      { type: 'text', name: 'songs', max: 20000 }, { type: 'select', name: 'removed', values: ['yes', 'no'], maxSelect: 1 },
      { type: 'autodate', name: 'created', onCreate: true, onUpdate: false }, { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
    ],
  }));
  const settings = app.settings(), rules = (label, maxRequests, duration) => ({ label, maxRequests, duration });
  unmarshal({ rateLimits: { enabled: true, rules: [rules('*:auth', 5, 60), rules('POST /api/shoegaze/setup', 5, 60), rules('POST /api/shoegaze/password', 5, 60), rules('POST /api/shoegaze/join', 5, 60), rules('POST /api/shoegaze/leave', 5, 60), rules('/api/', 300, 10)] } }, settings);
  app.save(settings);
}, (app) => { app.delete(app.findCollectionByNameOrId('playlists')); });
