// The rabbit finds the right song, and hears which ones are alike.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bare, best, sameBand, sameTitle } from '../rabbit/find.js';
import { directions, make, pack, use } from '../rabbit/recipe.js';
const pick = (name, title, ...found) => best({ name, title }, found.map(([band, t]) => ({ band, title: t, preview: 'x' })))?.title;

test('the same song, written in another way', () => {
  for (const [a, b, c, d] of [['The Waterfalls', 'Fall', 'Waterfalls', 'Fall'], ['Virgins', 'Pale Fire', 'VIRGINS', 'Pale Fire (Remastered 2021)'], ['Camollís', 'Distante pt. 1', 'Camollis', 'Distante, Pt. 1'],
    ['nabeel - نبيل', 'lazim alshams - لازم الشمس', 'nabeel', 'lazim alshams'], ['クレナズム', '白い記憶', 'クレナズム', '白い記憶'], ['Mira (2)', 'Stone', 'Mira', 'Stone'], ['Neonic Sundrive', 'Wait For You', 'Neonic Sundrive', 'Wait For Youu'], ['Giant Surprise', 'Missing (Official Video)', 'Giant Surprise', 'Missing']]) assert.equal(pick(a, b, [c, d]), d, `${a}, ${b}`);
});
test('another song, another band or another take is not it', () => {
  for (const [a, b, c, d] of [['Dandelion', 'Salir', 'Dandelion Hands', 'Salir'], ['Violet', 'Shiver', 'Violet', 'Shivers Down'], ['Lillet Blanc', 'Foul Play', 'Lillet Blanc', 'Foul Play (Live)'], ['Ride', 'Seagull', 'Ride', 'Seagull (Someone Remix)'], ['Whirr', 'Mumble', 'Blur', 'Mumble'], ['Wipe', 'Regret', 'Swipe', 'Regret']]) assert.equal(pick(a, b, [c, d]), undefined, `${a}, ${b}`);
  assert.equal(pick('Ride', 'Seagull (Live)', ['Ride', 'Seagull'], ['Ride', 'Seagull (Live)']), 'Seagull (Live)');
});
test('words', () => { assert.equal(bare('Drain (Official Video)'), 'Drain'); assert.equal(sameBand('A, B', 'B') > 0.9, false); assert.ok(sameBand('Seasurfer & Julian', 'Seasurfer') > 0.9); assert.equal(sameTitle('R.', 'R.'), 1); });

test('songs of one band end up close, with a recipe that learned from other bands', () => {
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, g = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(6.283 * r());
  const songs = []; for (let b = 0; b < 120; b++) { const home = Array.from({ length: 86 }, (_, i) => (i < 20 ? g() : 0)); for (let k = 0; k < 4; k++) songs.push({ by: 'b' + b, v: home.map((h, i) => h + g() * (i < 20 ? 0.7 : 3)) }); }
  const recipe = make(songs); assert.equal(recipe.way, 'bands'); assert.ok(recipe.said.bands > 0.4 && recipe.said.bands > recipe.said.plain, JSON.stringify(recipe.said));
  assert.equal(use(recipe, songs[0].v).length, 24); assert.equal(Buffer.from(pack(recipe, songs[0].v), 'base64').length, 24);
  assert.deepEqual(directions([[2, 0], [0, 5]]).map(([l]) => Math.round(l)), [5, 2]);
});
