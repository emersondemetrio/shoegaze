// Turns the data files into songs and lists. No page code in here.
const read = (name) => fetch(`data/${name}.json`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });

const sortKey = (artist) => artist.replace(/^the\s+/i, '').replace(/^[^\p{L}\p{N}]+/u, '').normalize('NFKD').replace(/\p{M}/gu, '').toUpperCase();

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
  const list = (p) => ({ ...p, n: String(p.n), songs: p.songs.map((id) => byId.get(id)).filter(Boolean) });
  return { all, byId, volumes: volumes.playlists.map(list), mine: mine.map(list), blocked: volumes.playlists.flatMap((p) => p.videos.filter((v) => v.blocked).map((v) => v.v)) };
}
