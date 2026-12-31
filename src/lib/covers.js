// A painted cover for a name. It is painted when it comes near the screen, one per idle moment.
import { paint } from './skies.js';
import { colors } from './colors.svelte.js';
const idle = window.requestIdleCallback || setTimeout;
// It never changes, whatever colors the site has on. Only what belongs to the site follows them (themed).
export const cover = (name, themed = false) => (canvas) => {
  if (themed) void colors.name; // painted again in new colors
  let gone = false;
  const eye = new IntersectionObserver((e) => {
    if (!e.at(-1).isIntersecting) return;
    eye.disconnect();
    idle(() => { if (!gone) paint(canvas, name, themed); }, { timeout: 300 });
  }, { rootMargin: '200px' });
  eye.observe(canvas);
  return () => { gone = true; eye.disconnect(); };
};
