import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { server } from '../server/plays.js';

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', L = '2026-12-29T20:00:00.000Z', S = 'ff38a2206c';
const start = () => {
  const db = new PGlite(), answer = server(async (text, values) => (await db.query(text, values)).rows);
  return async (body, key, more = {}) => {
    const r = await answer(new Request('https://x/api/plays', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { origin: 'https://emerson.run', ...(key && { authorization: 'Bearer ' + key }) }, ...more }));
    return { status: r.status, origin: r.headers.get('access-control-allow-origin'), ...(await r.json().catch(() => ({}))) };
  };
};

test('two devices add up, and sending twice changes nothing', async () => {
  const post = start(), { key } = await post({ claim: true });
  assert.equal(key.length, 48);
  await post({ device: A, plays: { [S]: { s: 3, p: 2, f: 1, l: L } } }, key);
  await post({ device: A, plays: { [S]: { s: 3, p: 2, f: 1, l: L } } }, key);
  assert.deepEqual((await post({ device: B, plays: { [S]: { s: 1, l: L } } }, key)).others, { [S]: { s: 3, p: 2, f: 1, l: L } });
  assert.deepEqual((await post({ device: A }, key)).others, { [S]: { s: 1, p: 0, f: 0, l: L } });
  // A count never goes down.
  await post({ device: A, plays: { [S]: { s: 1, l: L } } }, key);
  assert.equal((await post({ device: B }, key)).others[S].s, 3);
});
test('only the owner gets in', async () => {
  const post = start(), { key } = await post({ claim: true });
  assert.equal((await post({ claim: true })).status, 409);
  assert.equal((await post({ device: A })).status, 401);
  assert.equal((await post({ device: A }, key.replace(/.$/, (c) => (c === '0' ? '1' : '0')))).status, 401);
  assert.equal((await post({ device: A }, key)).status, 200);
});
test('nonsense is refused', async () => {
  const post = start(), { key } = await post({ claim: true });
  assert.equal((await post('{', key)).status, 400);
  for (const body of [{}, { device: 'x' }, { device: A, plays: { x: { s: 1, l: L } } }, { device: A, plays: { [S]: { s: -1, l: L } } }, { device: A, plays: { [S]: { s: '1; drop table plays', l: L } } }, { device: A, plays: { [S]: { s: 1, l: 'x' } } }, { device: A, plays: { [S]: null } }]) assert.equal((await post(body, key)).status, 400, JSON.stringify(body));
  assert.equal((await post({}, key, { headers: { origin: 'https://evil.example' } })).origin, 'https://emerson.run');
});
