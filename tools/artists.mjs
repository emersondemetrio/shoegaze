// Who made the Spotify tracks we have: reads the public player page of one track per band (up to three), slowly. ask.json -> artists.json.
import { readFile, writeFile } from 'node:fs/promises';
const ask = JSON.parse(await readFile('ask.json', 'utf8')), out = JSON.parse(await readFile('artists.json', 'utf8').catch(() => '{}')), LIMIT = Number(process.env.LIMIT) || Infinity;
const nap = (ms) => new Promise((go) => setTimeout(go, ms)), fold = (t) => t.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/^the\s+/, '').replace(/[^\p{L}\p{N}]/gu, '');
let n = 0, bad = 0;
for (const [by, { name, tracks }] of Object.entries(ask).slice(0, LIMIT)) {
  if (out[by]) continue;
  const seen = [];
  for (const id of tracks) {
    await nap(650);
    // An answer can also stop halfway, so the text is read in here too.
    let text = ''; const r = await fetch('https://open.spotify.com/embed/track/' + id, { signal: AbortSignal.timeout(20000) }).then(async (x) => { text = await x.text(); return x; }).catch(() => null);
    if (!r?.ok) { console.log('no answer', r?.status, id); if (r?.status === 429) await nap(60000); if (++bad > 25) { console.log('too many, stopping'); await writeFile('artists.json', JSON.stringify(out)); process.exit(0); } continue; }
    const data = /<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s.exec(text)?.[1];
    let artists = []; try { artists = JSON.parse(data).props.pageProps.state.data.entity.artists; } catch { console.log('not readable', id, text.length); continue; }
    for (const a of artists) seen.push([a.name, a.uri?.split(':').pop()]);
    if (artists.some((a) => fold(a.name) === fold(name))) break;
  }
  const same = seen.find(([x]) => fold(x) === fold(name));
  if (!seen.length) continue; // nothing was said: ask again the next time
  out[by] = { name, same: same?.[1] || '', seen };
  if (++n % 100 === 0) { console.log(n); await writeFile('artists.json', JSON.stringify(out)); }
}
await writeFile('artists.json', JSON.stringify(out)); const all = Object.values(out); console.log('asked', all.length, 'same name', all.filter((x) => x.same).length, 'not', all.filter((x) => !x.same).slice(0, 15).map((x) => x.name + ' <> ' + x.seen.map((y) => y[0])).join(' | '));
