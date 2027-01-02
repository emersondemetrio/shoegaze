/// <reference path="../pb_data/types.d.ts" />
// Songs the admin added from a YouTube link. One row is a song in one place of one video. Everybody gets them with the wall.
// batch: everything that came with one link, so it can be taken back at once.
migrate((app) => {
  const text = (name, max, more) => ({ type: 'text', name, max, ...more });
  app.save(new Collection({
    type: 'base', name: 'added', listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
    indexes: ['CREATE UNIQUE INDEX idx_added_one ON added (song, v, t)', 'CREATE INDEX idx_added_batch ON added (batch)'],
    fields: [text('song', 10, { required: true }), text('artist', 200, { required: true }), text('title', 200, { required: true, presentable: true }), text('album', 200),
      text('v', 11, { required: true }), { type: 'number', name: 't', min: 0 }, { type: 'number', name: 'e', min: 0 },
      text('batch', 40, { required: true }), text('batch_name', 200), text('lists', 2000), text('at', 30, { required: true })],
  }));
}, (app) => { app.delete(app.findCollectionByNameOrId('added')); });
