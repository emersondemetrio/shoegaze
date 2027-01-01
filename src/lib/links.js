// Where a song is, and where to find more. Each one: [site, link, searched]. With `searched` it is only a search.
import { pagesOf } from './bands.svelte.js';

const secure = (url) => /^https:/.test(url || '');
const no = (title) => (title === 'title unknown' ? '' : title);
const android = /Android/.test(navigator.userAgent), hand = android || /iPhone|iPad/.test(navigator.userAgent);
// The app of Spotify on a phone does not understand a search with a filter (artist:"any"), so it gets plain words.
// Android opens the app at the search itself. Without the app the browser goes to the page.
export function spotifySearch(title, name, bands) {
  if (!hand) return 'https://open.spotify.com/search/' + (bands ? `${encodeURIComponent(name)}/artists` : encodeURIComponent(`${title} artist:"${name}"`.trim()));
  const words = encodeURIComponent(`${name} ${title}`.trim()), page = 'https://open.spotify.com/search/' + words;
  return android ? `intent:search:${words}#Intent;scheme=spotify;package=com.spotify.music;S.browser_fallback_url=${encodeURIComponent(page)};end` : page;
}
// Only places that have this very song.
export function sourcesOf(s) {
  const all = s.videos.map((x) => (x.on ? [x.on, x.link] : ['youtube', `https://www.youtube.com/watch?v=${x.v}&t=${x.t || 0}s`]));
  for (const [site, url] of Object.entries(s.links)) if (secure(url)) all.push([site, url]);
  return all.filter(([site, url], i) => secure(url) && all.findIndex(([x]) => x === site) === i);
}
// A search on every site: for the song, or for its band when there is no song. A site of the band that is known opens there instead.
function search(name, title, known, s) {
  const q = encodeURIComponent(`${name} ${title}`.trim()), band = !s;
  const all = [['bandcamp', 'https://bandcamp.com/search?q=' + q + (band ? '&item_type=b' : '')], ['soundcloud', 'https://soundcloud.com/search' + (band ? '/people' : '') + '?q=' + q], ['spotify', spotifySearch(s?.links.spotify ? '' : title, name, band || !!s.links.spotify)],
    ['youtube', 'https://www.youtube.com/results?search_query=' + (band ? encodeURIComponent(name + ' shoegaze') : q)], ...(band ? [['instagram', 'https://www.google.com/search?q=' + encodeURIComponent(`${name} shoegaze band instagram`)]] : []),
    ['google', 'https://www.google.com/search?q=' + encodeURIComponent(band ? `"${name}" shoegaze band` : ['shoegaze song', title && `"${title}"`, `by band "${name}"`, s.album, s.year].filter(Boolean).join(' '))]];
  return all.filter(([site]) => !known.some(([x]) => x === site)).map(([site, url]) => [site, url, true]);
}
const pages = (by) => pagesOf(by).filter(([, url]) => secure(url));
// A song only gets the places to listen. The other pages of its band are on the page of the band.
export const moreOf = (s) => { const known = pages(s.by).filter(([site]) => ['bandcamp', 'spotify', 'soundcloud', 'youtube'].includes(site)); return [...known, ...search(s.name, no(s.title), known, s)]; };
// The same for a band: its own pages, and a search on the sites that are left.
export const sourcesOfBand = (band) => pages(band.songs[0].by);
export const moreOfBand = (band) => search(band.name, '', sourcesOfBand(band));
