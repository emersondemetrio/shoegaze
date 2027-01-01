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
  const save = () => { writeFileSync(path + '.new', JSON.stringify(now)); renameSync(path + '.new', path); };
  const sleep = (ms) => new Promise((r) => { setTimeout(r, ms).unref(); });
  // MusicBrainz is often busy. Ask again, slower each time.
  async function ask(what, offset) {
    for (let go = 1; ; go++) {
      await sleep(wait * Math.min(go * go, 40));
      try {
        const r = await fetch(`${from}${what}?query=${encodeURIComponent(`tag:(${query})`)}&fmt=json&limit=${PAGE}&offset=${offset}`, { headers: { 'user-agent': 'shoegaze.io/2.0 ( https://shoegaze.io )', accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
        if (r.ok) return await r.json();
        if (go > 7) throw new Error(`MusicBrainz says ${r.status}`);
      } catch (error) { if (go > 7) throw error; }
    }
  }
  // Bands that are called shoegaze, and the bands behind the records that are.
  const KINDS = [['artist', 'artists', (x) => x], ['release-group', 'release-groups', (x) => (x['artist-credit']?.length === 1 ? x['artist-credit'][0].artist : null)]];
  // One reading takes many questions. What came so far is in `now.part`, so the next try goes on from there, also after a restart.
  async function fresh() {
    if (busy || Date.now() - now.at < WEEK) return;
    busy = true;
    const part = now.part ||= { kind: 0, offset: 0, bands: [] };
    try {
      while (part.kind < KINDS.length) {
        const [what, list, band] = KINDS[part.kind], x = await ask(what, part.offset);
        for (const a of x[list].filter(says).map(band)) if (a?.name && !['Various Artists', '[unknown]', '[no artist]'].includes(a.name)) part.bands.push(a.name);
        part.offset += PAGE;
        if (part.offset >= Math.min(x.count, 20000)) { part.kind++; part.offset = 0; }
        part.bands = [...new Set(part.bands)];
        if (!now.at) now.bands = part.bands; // the first time, some are better than none
        save();
      }
      const bands = part.bands.sort((a, b) => a.localeCompare(b, 'en')), before = now.at ? now.bands.length : 0;
      delete now.part;
      if (bands.length < before * 0.8) throw new Error(`only ${bands.length} bands, there were ${before}`);
      now = { at: Date.now(), bands }; save();
      console.log(`the scene: ${bands.length} bands`);
    } catch (error) { console.error(`the scene waits, ${part.bands.length} bands so far:`, error.message); } finally { busy = false; }
  }
  return { fresh, get bands() { return now.bands; } };
}
