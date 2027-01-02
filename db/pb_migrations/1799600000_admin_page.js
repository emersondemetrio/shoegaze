/// <reference path="../pb_data/types.d.ts" />
// The admin is a shoegazer too, with the same locks as everybody. The favorites are public on the site already, so they start on the page.
migrate((app) => {
  try { const user = app.findFirstRecordByFilter('users', "role = 'admin'"); user.set('stars', 'yes'); app.save(user); } catch (error) { /* nobody yet */ }
}, () => {});
