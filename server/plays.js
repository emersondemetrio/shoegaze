// The play counts of one person, from all their devices.
// Each device sends its own totals, and they are saved per device. Sending the same thing twice changes nothing,
// and a count never goes down. What you see is the sum over all devices.
const SITES = ['https://emerson.run', 'http://localhost:5173'];
const TABLES = [
  // One owner: the first browser that asks gets the key. Only its hash is saved.
  'create table if not exists owner (one boolean primary key default true check (one), key_hash text not null, since timestamptz not null default now())',
  `create table if not exists plays (device uuid, song text, started int not null default 0, played int not null default 0, finished int not null default 0,
    last timestamptz not null, primary key (device, song))`,
];
const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
const hash = async (text) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const count = (n) => (n === undefined ? 0 : Number.isInteger(n) && n >= 0 && n < 1e6 ? n : NaN);

// query(text, values) gives the rows.
export function server(query) {
  let ready;
  const tables = () => (ready ||= (async () => { for (const t of TABLES) await query(t, []); })().catch((error) => { ready = null; throw error; }));

  return async function answer(request) {
    const from = request.headers.get('origin');
    const headers = { 'access-control-allow-origin': SITES.includes(from) ? from : SITES[0], 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'POST', 'access-control-max-age': '86400', vary: 'origin', 'cache-control': 'no-store' };
    const say = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { ...headers, 'content-type': 'application/json' } });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return say(405, { error: 'post only' });
    let body;
    try { const text = await request.text(); if (text.length > 1e6) return say(413, { error: 'too much' }); body = JSON.parse(text) || {}; } catch { return say(400, { error: 'not json' }); }
    await tables();

    if (body.claim) {
      const key = hex(crypto.getRandomValues(new Uint8Array(24)));
      const rows = await query('insert into owner (key_hash) values ($1) on conflict do nothing returning one', [await hash(key)]);
      return rows.length ? say(200, { key }) : say(409, { error: 'taken' });
    }

    const key = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
    if (!key || !(await query('select one from owner where key_hash = $1', [await hash(key)])).length) return say(401, { error: 'wrong key' });
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(body.device || '')) return say(400, { error: 'no device' });
    const songs = Object.entries(body.plays || {}), cols = [[], [], [], [], []];
    for (const [id, x] of songs) {
      const row = [id, count(x?.s), count(x?.p), count(x?.f), new Date(x?.l)];
      if (!/^[0-9a-f]{10}$/.test(id) || row.slice(1).some((n) => Number.isNaN(Number(n)))) return say(400, { error: 'bad song' });
      row[4] = row[4].toISOString();
      row.forEach((v, i) => cols[i].push(v));
    }
    if (songs.length) {
      await query(`insert into plays (device, song, started, played, finished, last)
        select $1::uuid, * from unnest($2::text[], $3::int[], $4::int[], $5::int[], $6::timestamptz[])
        on conflict (device, song) do update set started = greatest(plays.started, excluded.started), played = greatest(plays.played, excluded.played),
          finished = greatest(plays.finished, excluded.finished), last = greatest(plays.last, excluded.last)`, [body.device, ...cols]);
    }
    // The device knows its own counts, so it only gets those of the others.
    const rows = await query('select song, sum(started)::int as s, sum(played)::int as p, sum(finished)::int as f, max(last) as l from plays where device <> $1::uuid group by song', [body.device]);
    return say(200, { others: Object.fromEntries(rows.map(({ song, s, p, f, l }) => [song, { s, p, f, l: new Date(l).toISOString() }])) });
  };
}
