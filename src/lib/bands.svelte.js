// Where every band lives online. public/data/bands.json comes from MusicBrainz and from what Emerson adds by hand.
// Pages added here are kept in this browser at once, and in the repo after "keep on github".
import { store } from './store.js';

let added = {};
try { added = JSON.parse(store.get('pages')) || {}; } catch { /* start clean */ }
const mine = $state(added);
const kept = $state({ bands: {} });
let loading = null;
export const wakeBands = () => loading ||= fetch('data/bands.json', { cache: 'no-cache' }).then((r) => r.json()).then((x) => { kept.bands = x; }).catch(() => { loading = null; });

const SITES = [['youtube', /(^|\.)(youtube\.com|youtu\.be)$/], ['bandcamp', /(^|\.)bandcamp\.com$/], ['soundcloud', /(^|\.)soundcloud\.com$/], ['spotify', /(^|\.)spotify\.com$/],
  ['instagram', /(^|\.)instagram\.com$/], ['facebook', /(^|\.)facebook\.com$/], ['last.fm', /(^|\.)last\.fm$/], ['discogs', /(^|\.)discogs\.com$/]];
export function siteName(link) {
  try {
    const url = new URL(link);
    return url.protocol === 'https:' || url.protocol === 'http:' ? SITES.find(([, host]) => host.test(url.hostname))?.[0] || url.hostname.replace(/^www\./, '') : null;
  } catch { return null; }
}
const rank = (name) => { const i = SITES.findIndex(([x]) => x === name); return i < 0 ? 5.5 : i; };
export const bandOf = (key) => kept.bands[key] || {};
export const pagesOf = (key) => [...new Set([...(mine[key] || []), ...(bandOf(key).pages || [])])].map((url) => [siteName(url), url]).filter(([name]) => name).sort((a, b) => rank(a[0]) - rank(b[0]));
export function addPage(key, text) {
  const url = text.trim();
  if (!siteName(url) || /\s/.test(url)) return false;
  mine[key] = [...new Set([...(mine[key] || []), url])];
  store.set('pages', JSON.stringify(mine));
  return true;
}
// Lines that tools/apply.mjs understands.
export const unsavedPages = () => Object.entries(mine).flatMap(([key, urls]) => urls.filter((u) => !bandOf(key).pages?.includes(u)).map((u) => `band ${encodeURIComponent(key)} ${u}`));
export const anyPages = () => Object.keys(mine).length > 0;
