// The play counts of one person, from all their devices.
// Each device sends its own totals, and they are saved per device. Sending the same thing twice changes nothing,
// and a count never goes down. What you see is the sum over all devices.
import { createHash, randomBytes } from 'node:crypto';

const hash = (text) => createHash('sha256').update(text).digest('hex');
const count = (n) => (n === undefined ? 0 : Number.isInteger(n) && n >= 0 && n < 1e6 ? n : NaN);

// db is a DatabaseSync of node:sqlite.
export function plays(db) {
  // One owner: the first browser that asks gets the key. Only its hash is saved.
  db.exec(`create table if not exists owner (one integer primary key check (one = 1), key_hash text not null, since text not null);
    create table if not exists plays (device text, song text, started int not null, played int not null, finished int not null, last text not null, primary key (device, song)) without rowid;`);
  const claim = db.prepare('insert into owner values (1, ?, ?) on conflict do nothing');
  const owner = db.prepare('select one from owner where key_hash = ?');
  const put = db.prepare(`insert into plays values (?, ?, ?, ?, ?, ?) on conflict do update set started = max(started, excluded.started),
    played = max(played, excluded.played), finished = max(finished, excluded.finished), last = max(last, excluded.last)`);
  const others = db.prepare('select song, sum(started) s, sum(played) p, sum(finished) f, max(last) l from plays where device <> ? group by song');

  // Gives [status, answer].
  return function answer(body, key) {
    if (body?.claim) {
      const made = randomBytes(24).toString('hex');
      return claim.run(hash(made), new Date().toISOString()).changes ? [200, { key: made }] : [409, { error: 'taken' }];
    }
    if (!key || !owner.get(hash(key))) return [401, { error: 'wrong key' }];
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(body?.device || '')) return [400, { error: 'no device' }];
    const rows = [];
    for (const [id, x] of Object.entries(body.plays || {})) {
      const row = [id, count(x?.s), count(x?.p), count(x?.f)], last = new Date(x?.l);
      if (!/^[0-9a-f]{10}$/.test(id) || row.slice(1).some(Number.isNaN) || Number.isNaN(Number(last))) return [400, { error: 'bad song' }];
      rows.push([...row, last.toISOString()]);
    }
    db.exec('begin');
    try { for (const row of rows) put.run(body.device, ...row); db.exec('commit'); } catch (error) { db.exec('rollback'); throw error; }
    // The device knows its own counts, so it only gets those of the others.
    return [200, { others: Object.fromEntries(others.all(body.device).map(({ song, ...x }) => [song, x])) }];
  };
}
