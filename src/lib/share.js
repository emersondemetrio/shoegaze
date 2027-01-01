// Shares an address of the site: the phone's own way to share, or the link is copied.
import { linkTo } from './road.js';
export async function share(title, path, say) {
  const url = linkTo(path);
  if (navigator.share) { try { await navigator.share({ title, url }); } catch { /* closed */ } return; }
  try { await navigator.clipboard.writeText(url); say('Link copied.'); } catch { say(url, 12); }
}
