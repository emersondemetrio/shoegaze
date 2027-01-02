// How a name is written on the page: "pink haze" is Pink Haze.
export const title = (text) => (text === 'mbv' ? text : text.replace(/(^| )[a-z]/g, (x) => x.toUpperCase()));
// A compilation by its number, and All Songs when there is no playlist.
export const listName = (p) => (!p ? 'All Songs' : Number(p.n) ? `Compilation #${p.n}` : p.name);
const SITES = { youtube: 'YouTube', soundcloud: 'SoundCloud', bandcamp: 'Bandcamp', spotify: 'Spotify', instagram: 'Instagram', site: 'Their Site' };
export const siteName = (name) => SITES[name] || (/\.(?!fm$)/.test(name) ? name : title(name));
