import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { llms } from './llms.js';

const { 'llms.txt': short, 'llms-full.txt': full } = llms();
test('llms.txt is short, starts with the name, and its data files exist', () => {
  assert.match(short, /^# shoegaze\.io\n\n> /);
  assert.ok(short.length < 6000);
  const files = [...short.matchAll(/\]\((data\/[^)]+)\)/g)].map((m) => m[1]);
  assert.ok(files.length > 4);
  for (const file of files) assert.ok(existsSync(join(import.meta.dirname, '..', 'public', file)), file);
  assert.doesNotMatch(short + full.slice(0, 5000), /undefined|NaN|\[object/);
});
test('llms-full.txt has every song once', () => {
  const songs = [...full.matchAll(/^- \[.*\]\(https:\/\/shoegaze\.io\/s\/([0-9a-f]{10})\)/gm)].map((m) => m[1]);
  assert.equal(new Set(songs).size, songs.length);
  assert.ok(short.includes(`${songs.length.toLocaleString('en')} songs you can play`));
  assert.ok(!/\/undefined\)/.test(full));
});
