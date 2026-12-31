// Where the video lies: <div {@attach spot()}>. It lives elsewhere on the page and only moves by CSS, because an iframe that moves in the page starts again.
// The place can change without its size changing, so every frame has a look. It only writes when something moved.
// seen(yes): whether the place is on the screen.
export const spot = (seen) => (node) => {
  let was = '', frame;
  const root = document.documentElement.style;
  const look = () => {
    const b = node.getBoundingClientRect(), now = [b.left, b.top + scrollY, b.width, b.height].join(' ');
    if (now !== was) { was = now; root.setProperty('--fx', b.left + 'px'); root.setProperty('--fy', b.top + scrollY + 'px'); root.setProperty('--fw', b.width + 'px'); root.setProperty('--fh', b.height + 'px'); }
    seen?.(b.bottom > 120 && b.top < innerHeight - 120);
    frame = requestAnimationFrame(look);
  };
  look();
  return () => { cancelAnimationFrame(frame); seen?.(false); };
};
