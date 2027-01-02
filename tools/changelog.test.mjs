// The Changelog fills itself from what comes to main.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { grow, wordsOf } from './changelog.js';
import { LOOKS } from '../src/lib/haze.js';
const file = JSON.parse(readFileSync('public/data/changelog.json'));
const base = { until: '2027-01-02T00:00:00-03:00', days: [{ day: 4, date: '2027-01-01', name: 'A Day', look: 'sunset', hours: [{ at: 23, name: 'One', text: 'Two.' }] }] };
const push = (at, subject, more) => ({ at, by: 'Emerson', subject, body: '', merge: false, ...more });

test('the file is in order, and every look exists', () => {
  const looks = new Set([...LOOKS.map((x) => x.name), 'sunset']);
  for (const d of file.days) { assert.ok(looks.has(d.look), d.look); assert.equal(Date.parse(d.date) - Date.UTC(2026, 11, 28), d.day * 86400000); assert.deepEqual(d.hours.map((h) => h.at), d.hours.map((h) => h.at).toSorted((a, b) => a - b)); assert.ok(d.hours.every((h) => h.name && h.text)); }
});
test('a push makes a track, in the hour of Florianópolis', () => {
  const { days } = grow(base, [push('2027-01-02T03:20:00Z', 'A changelog: every hour is a track')]);
  assert.equal(days[1].day, 5); assert.deepEqual(days[1].hours, [{ at: 0, name: 'A changelog', text: 'Every hour is a track.' }]);
});
test('a second one in the same hour joins it, also in an hour written by hand', () => {
  const { days } = grow({ ...base, until: '2027-01-01T23:10:00-03:00' }, [push('2027-01-01T23:40:00-03:00', 'Three'), push('2027-01-01T23:05:00-03:00', 'Old news')]);
  assert.equal(days[0].hours[0].text, 'Two. Three.'); assert.equal(base.days[0].hours[0].text, 'Two.');
});
test('a merged pull request says its title', () => assert.equal(wordsOf(push('', 'Merge pull request #83 from x/y', { merge: true, body: 'Electronic, a new mood\n\nmore' })), 'Electronic, a new mood'));
test('robots and housekeeping stay out', () => {
  assert.equal(wordsOf(push('', 'Copy of the stars', { by: 'github-actions[bot]' })), '');
  for (const x of ['New password for the admin', "Merge branch 'main' into x", 'Readme: the sky']) assert.equal(wordsOf(push('', x)), '', x);
  assert.equal(wordsOf(push('', 'Moods as records. Closes #49')), 'Moods as records');
});
