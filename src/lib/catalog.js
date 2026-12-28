// Turns the data files into songs and lists. No page code in here.
const read = (name) => fetch(`data/${name}.json`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });

const sortKey = (artist) => artist.replace(/^the\s+/i, '').replace(/^[^\p{L}\p{N}]+/u, '').normalize('NFKD').replace(/\p{M}/gu, '').toUpperCase();

// For matching text: no case, no accents, one space between words.
export const fold = (text) => String(text ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// The same band written in two ways ("Lazy Room", "LAZYROOM") is one artist.
const artistKey = (artist) => fold(artist).replaceAll(' ', '') || artist;

export async function loadCatalog() {
  const [data, links, volumes, mine] = await Promise.all(['songs', 'links', 'playlists', 'mine'].map(read));
  const byId = new Map(data.songs.map((s) => {
    const more = links[s.id] || {}, key = sortKey(s.artist);
    return [s.id, {
      ...s, key, letter: /^[A-Z]/.test(key) ? key[0] : '#', name: s.artist.replace(/\s+\(\d+\)$/, ''),
      album: s.album || more.album, year: s.year || (s.album ? undefined : more.year),
      links: { ...more.links, ...s.links }, artistLinks: more.artistLinks || {}, videos: s.videos || [],
    }];
  }));
  const all = [...byId.values()].sort((a, b) => (a.letter === '#') - (b.letter === '#') || a.key.localeCompare(b.key, 'en'));
  const artists = new Map();
  for (const s of all) {
    s.by = artistKey(s.artist);
    s.text = ` ${fold(`${s.name} ${s.title} ${s.album || ''}`)}`;
    if (!artists.has(s.by)) artists.set(s.by, { n: 'artist/' + s.by, name: s.name, artist: true, videos: [], songs: [] });
    artists.get(s.by).songs.push(s);
  }
  const list = (p) => ({ ...p, n: String(p.n), songs: p.songs.map((id) => byId.get(id)).filter(Boolean) });
  return { all, byId, artists, volumes: volumes.playlists.map(list), mine: mine.map(list), blocked: volumes.playlists.flatMap((p) => p.videos.filter((v) => v.blocked).map((v) => v.v)) };
}
