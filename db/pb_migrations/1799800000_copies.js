/// <reference path="../pb_data/types.d.ts" />
// Every night, at 2:40 in Florianópolis, PocketBase puts a whole copy of itself in its backups folder, and keeps the last seven. jobs/keeper.js checks it and keeps its own.
migrate((app) => {
  const s = app.settings(); s.backups.cron = '40 5 * * *'; s.backups.cronMaxKeep = 7; app.save(s);
}, (app) => {
  const s = app.settings(); s.backups.cron = ''; app.save(s);
});
