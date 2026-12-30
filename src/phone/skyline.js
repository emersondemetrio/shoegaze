// The sky behind a page ends where this part of it ends.
export const skyline = (node) => {
  const o = new ResizeObserver(() => { document.documentElement.style.setProperty('--sky', `${node.offsetTop + node.offsetHeight}px`); });
  o.observe(node);
  return () => o.disconnect();
};
// How long the longest word is, so a name fits on the screen. Asian letters are almost twice as wide.
export const longest = (name) => Math.max(1, ...name.split(/[\s-]+/).map((w) => [...w].reduce((n, c) => n + (c > '\u2e80' ? 1.8 : /[MWmw@]/.test(c) ? 1.5 : /[ilIjtf.,'()!]/.test(c) ? 0.6 : 1), 0)));
