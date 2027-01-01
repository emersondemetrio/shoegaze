/// <reference path="../pb_data/types.d.ts" />
// My stories with songs and bands. about: 's/<song>' or 'b/<band>'. before: what it said until the last change. Everybody gets them with the wall.
migrate((app) => {
  const text = (name, max, more) => ({ type: 'text', name, max, ...more });
  app.save(new Collection({
    type: 'base', name: 'stories', listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
    indexes: ['CREATE UNIQUE INDEX idx_stories_about ON stories (about)'],
    fields: [text('about', 210, { required: true, presentable: true }), text('text', 20000), text('before', 20000), text('at', 30, { required: true })],
  }));
  const first = {
    'b/whirr': 'They have been playing in my life for 10 years or more. I would say more.',
    'b/desktoperror': "I remember listening to one of their songs and thinking: that's a very interesting guitar riff over there.\n\nA couple of weeks went by. I was with my guitar, just playing, and all of a sudden I was playing that riff. I didn't know I could.\n\nAnd at the same time I was like, oh, interesting. I know where they come from, and I know what they are doing.",
  };
  for (const about in first) { const r = new Record(app.findCollectionByNameOrId('stories')); r.set('about', about); r.set('text', first[about]); r.set('at', '2027-01-01T16:20:00.000Z'); app.save(r); }
}, (app) => { app.delete(app.findCollectionByNameOrId('stories')); });
