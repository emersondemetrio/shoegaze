// A painted cover for a name. It is painted when it comes near the screen, one per idle moment.
import { paint } from './skies.js';
import { colors } from './colors.svelte.js';
const idle = window.requestIdleCallback || setTimeout;
export const cover = (name) => (canvas) => {
  void colors.name; // painted again in new colors
  let gone = false;
  const eye = new IntersectionObserver((e) => {
    if (!e.at(-1).isIntersecting) return;
    eye.disconnect();
    idle(() => { if (!gone) paint(canvas, name); }, { timeout: 300 });
  }, { rootMargin: '200px' });
  eye.observe(canvas);
  return () => { gone = true; eye.disconnect(); };
};
