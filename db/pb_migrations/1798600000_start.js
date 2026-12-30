/// <reference path="../pb_data/types.d.ts" />
// Accounts, and what they say about songs and bands. Nobody writes to these directly: the routes in pb_hooks do, after checking.
migrate((app) => {
  const users = app.findCollectionByNameOrId('users');
  users.fields.add(new SelectField({ name: 'role', values: ['admin'], maxSelect: 1 }));
  // No sign up yet, and nobody changes their own role. A sign in lasts 90 days, and every visit starts it over.
  unmarshal({ createRule: null, updateRule: null, deleteRule: null, listRule: 'id = @request.auth.id', viewRule: 'id = @request.auth.id', authToken: { duration: 7776000 }, oauth2: { enabled: false }, otp: { enabled: false } }, users);
  app.save(users);

  const mine = 'user = @request.auth.id';
  const user = () => ({ type: 'relation', name: 'user', collectionId: users.id, maxSelect: 1, required: true, cascadeDelete: true });
  const text = (name, max, more) => Object.assign({ type: 'text', name, max }, more || {});
  const yes = (name) => ({ type: 'select', name, values: ['yes', 'no'], maxSelect: 1 }); // empty: never said
  const make = (name, fields, indexes) => app.save(new Collection({ type: 'base', name, listRule: mine, viewRule: mine, createRule: null, updateRule: null, deleteRule: null, indexes,
    fields: [user(), ...fields, { type: 'autodate', name: 'created', onCreate: true, onUpdate: false }, { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true }] }));

  make('marks', [text('song', 10, { required: true }), text('name', 400, { presentable: true }), yes('star'), text('star_at', 30), text('grade', 4, { pattern: '^(none|10|[1-9])$' }), text('moods', 60), yes('thumbs_down'), text('thumbs_down_at', 30), yes('removed'), text('video', 900)],
    ['CREATE UNIQUE INDEX idx_marks_one ON marks (user, song)']);
  make('bands', [text('band', 200, { required: true, presentable: true }), yes('follow'), text('follow_at', 30), text('pages', 20000)],
    ['CREATE UNIQUE INDEX idx_bands_one ON bands (user, band)']);
  make('plays', [text('song', 10, { required: true }), text('name', 400, { presentable: true }), text('device', 36, { required: true }), { type: 'number', name: 'started', onlyInt: true, min: 0 }, { type: 'number', name: 'played', onlyInt: true, min: 0 }, { type: 'number', name: 'finished', onlyInt: true, min: 0 }, text('last', 30)],
    ['CREATE UNIQUE INDEX idx_plays_one ON plays (user, device, song)']);
  make('history', [text('about', 400, { presentable: true }), text('what', 21000)], ['CREATE INDEX idx_history_user ON history (user, created)']);

  const settings = app.settings();
  unmarshal({
    meta: { appName: 'shoegaze', appURL: 'https://shoegaze.io', hideControls: true },
    logs: { maxDays: 7, logIP: false },
    trustedProxy: { headers: ['X-Forwarded-For'], useLeftmostIP: false },
    backups: { cron: '0 6 * * *', cronMaxKeep: 14 },
    // Five wrong passwords a minute, and then it waits.
    rateLimits: { enabled: true, rules: [{ label: '*:auth', maxRequests: 5, duration: 60 }, { label: 'POST /api/shoegaze/setup', maxRequests: 5, duration: 60 }, { label: 'POST /api/shoegaze/password', maxRequests: 5, duration: 60 }, { label: '/api/', maxRequests: 300, duration: 10 }] },
  }, settings);
  app.save(settings);
}, (app) => {
  for (const name of ['history', 'plays', 'bands', 'marks']) app.delete(app.findCollectionByNameOrId(name));
});
