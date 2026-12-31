import test from 'node:test';
import assert from 'node:assert/strict';
import { NAMES, lookOf, tones } from '../src/lib/skies.js';
import { LOOKS } from '../src/lib/haze.js';

test('every look can color a cover', () => {
  assert.deepEqual([...NAMES].sort(), LOOKS.map((l) => l.name).sort());
  for (const name of NAMES) assert.equal(tones('Teen Idle', false, name).length, 4);
});
test('a band keeps its look, and some have their own', () => {
  assert.equal(lookOf('Teen Idle'), 'pink haze');
  assert.equal(lookOf('Whirr'), 'pipe dreams');
  assert.equal(lookOf('SINKING SUMMER'), 'seabed sunset');
});
