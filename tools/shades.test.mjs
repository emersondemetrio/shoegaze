// The buttons make sense in every palette, and in the colors of every cover that Auto can put on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contrast, rgb, shades } from '../src/lib/shades.js';
import { LOOKS } from '../src/lib/haze.js';
const strong = (h) => { const c = rgb(h); return Math.max(...c) - Math.min(...c); };
const covers = Object.values(JSON.parse(readFileSync('public/data/covers.json')).sets).filter((x) => x[0] === '#').map((x) => { const [a, b, c, d] = x.split(' '); return { name: x, sky: [a, c, d], other: b, leak: [b, c, d].sort((p, q) => strong(q) - strong(p))[0] }; });
for (const [what, looks] of [['palette', LOOKS], ['cover', covers]]) test(`buttons in every ${what}`, () => {
  for (const look of looks.filter((l) => l.sky)) {
    const { night, vars: v } = shades(look);
    for (const k of ['--h1', '--h2']) {
      assert.ok(contrast(v[k], night) >= 5.9, `${look.name}: play ${k} ${v[k]} on ${night}`);
      // Play never looks switched off: it has a real color, or it is light.
      const c = rgb(v[k]), pure = (Math.max(...c) - Math.min(...c)) / Math.max(...c); assert.ok(pure > 0.3 || contrast(v[k], night) >= 7.9, `${look.name}: play is dull, ${v[k]}`);
    }
    assert.ok(contrast(v['--ink'], night) >= 12 && contrast(v['--off'], night) >= 3, `${look.name}: words or icons`);
  }
});
