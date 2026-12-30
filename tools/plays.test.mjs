import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { plays } from '../server/plays.js';

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', L = '2026-12-29T20:00:00.000Z', S = 'ff38a2206c';
const start = () => { const answer = plays(new DatabaseSync(':memory:')); return { post: answer, key: answer({ claim: true })[1].key }; };
const plain = (x) => JSON.parse(JSON.stringify(x));

test('two devices add up, and sending twice changes nothing', () => {
  const { post, key } = start();
  assert.equal(key.length, 48);
  for (let i = 0; i < 2; i++) post({ device: A, plays: { [S]: { s: 3, p: 2, f: 1, l: L } } }, key);
  assert.deepEqual(plain(post({ device: B, plays: { [S]: { s: 1, l: L } } }, key)), [200, { others: { [S]: { s: 3, p: 2, f: 1, l: L } } }]);
  assert.deepEqual(plain(post({ device: A }, key)[1].others), { [S]: { s: 1, p: 0, f: 0, l: L } });
  // A count never goes down.
  post({ device: A, plays: { [S]: { s: 1, l: L } } }, key);
  assert.equal(post({ device: B }, key)[1].others[S].s, 3);
});
test('only the owner gets in', () => {
  const { post, key } = start();
  assert.equal(post({ claim: true })[0], 409);
  assert.equal(post({ device: A })[0], 401);
  assert.equal(post({ device: A }, key.replace(/.$/, (c) => (c === '0' ? '1' : '0')))[0], 401);
  assert.equal(post({ device: A }, key)[0], 200);
});
test('nonsense is refused', () => {
  const { post, key } = start();
  for (const body of [null, {}, { device: 'x' }, { device: A, plays: { x: { s: 1, l: L } } }, { device: A, plays: { [S]: { s: -1, l: L } } }, { device: A, plays: { [S]: { s: '1; drop table plays', l: L } } }, { device: A, plays: { [S]: { s: 1, l: 'x' } } }, { device: A, plays: { [S]: null } }]) assert.equal(post(body, key)[0], 400, JSON.stringify(body));
});
