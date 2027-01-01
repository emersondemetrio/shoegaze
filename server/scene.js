// Every shoegaze band out there, for the Yellow Book. The list comes from MusicBrainz, where people write down who plays what. It is free to use,
// and asks for one question a second and for a name. Read once a week, and kept next to the play counts.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const TAGS = ['shoegaze', 'blackgaze', 'nugaze', 'nu gaze', 'doomgaze', 'grungegaze'], WEEK = 7 * 86400000, PAGE = 100;
const says = (x) => (x.tags || []).some((t) => t.count > 0 && TAGS.includes(t.name)); // a tag with no votes is one that people took back
const query = TAGS.map((t) => `"${t}"`).join(' OR ');

export function scene(folder, { from = 'https://musicbrainz.org/ws/2/', wait = 1300 } = {}) {
  const path = join(folder, 'scene.json');
  let now = { at: 0, bands: [] }, busy = false;
  try { now = JSON.parse(readFileSync(path, 'utf8')); } catch { /* not read yet */ }
  const sleep = (ms) => new Promise((r) => { setTimeout(r, ms).unref(); });
  async function ask(what, offset) {
    for (let go = 1; ; go++) {
      await sleep(wait * go * go);
      try {
        const r = await fetch(`${from}${what}?query=${encodeURIComponent(`tag:(${query})`)}&fmt=json&limit=${PAGE}&offset=${offset}`, { headers: { 'user-agent': 'shoegaze.io/2.0 ( https://shoegaze.io )' }, signal: AbortSignal.timeout(30000) });
        if (r.ok) return await r.json();
        if (go > 5) throw new Error(`MusicBrainz says ${r.status}`);
      } catch (error) { if (go > 5) throw error; }
    }
  }
  // Bands that are called shoegaze, and the bands behind the records that are.
  async function readAll() {
    const found = new Map(), add = (a) => { if (a?.name && a.name !== 'Various Artists' && a.name !== '[unknown]') found.set(a.id, a.name); };
    for (const [what, list, each] of [['artist', 'artists', add], ['release-group', 'release-groups', (x) => { if (x['artist-credit']?.length === 1) add(x['artist-credit'][0].artist); }]])
      for (let offset = 0, count = 1; offset < Math.min(count, 20000); offset += PAGE) { const x = await ask(what, offset); count = x.count; x[list].filter(says).forEach(each); }
    return [...new Set(found.values())].sort((a, b) => a.localeCompare(b, 'en'));
  }
  async function fresh() {
    if (busy || Date.now() - now.at < WEEK) return;
    busy = true;
    try {
      const bands = await readAll();
      if (bands.length < now.bands.length * 0.8) throw new Error(`only ${bands.length} bands, there were ${now.bands.length}`);
      now = { at: Date.now(), bands };
      writeFileSync(path + '.new', JSON.stringify(now)); renameSync(path + '.new', path);
      console.log(`the scene: ${bands.length} bands`);
    } catch (error) { console.error('no scene', error); } finally { busy = false; }
  }
  return { fresh, get bands() { return now.bands; } };
}
