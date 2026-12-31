// Where you are on the site. Every page has a real address (/s/ID, /a/ID, /90), so WhatsApp and Slack can read what a link is about.
// The old addresses had everything after a "#". They still open, and turn into the new one.
export const ROOT = new URL(document.baseURI).pathname;
export const here = () => { try { return decodeURIComponent(location.pathname.slice(ROOT.length)); } catch { return ''; } };
export const linkTo = (at) => location.origin + ROOT + at;
const tell = () => dispatchEvent(new Event('travel'));
// Goes to a page. With `instead` the way back does not lead to the page before it.
export function go(at, instead = false) {
  if (at === here()) return;
  history[instead ? 'replaceState' : 'pushState'](null, '', ROOT + at);
  queueMicrotask(tell);
}
// The address changes, and the page knows already.
export const rename = (at, instead) => history[instead ? 'replaceState' : 'pushState'](null, '', ROOT + at);
const old = () => { const at = location.hash.slice(1); if (at) history.replaceState(null, '', ROOT + at); return !!at; };
old();
addEventListener('hashchange', () => { if (old()) tell(); });
addEventListener('popstate', () => { if (!location.hash) tell(); });
