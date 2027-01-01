// A row that scrolls sideways can be held with the mouse and pulled: <div class="shelf" {@attach drag}>. Let go while it moves, and it glides to a stop.
// A finger already does this by itself. A press that does not move is still a click, and a pull never is one.
const calm = matchMedia('(prefers-reduced-motion:reduce)');

export const drag = (row) => {
  let from = 0, left = 0, speed = 0, last = 0, when = 0, frame = 0, down = false, moved = false;
  const stop = () => { cancelAnimationFrame(frame); frame = 0; row.classList.remove('pulled'); };
  const glide = (then) => (now) => {
    const ms = Math.min(40, now - then), was = row.scrollLeft;
    left -= speed * ms; row.scrollLeft = left; speed *= 0.995 ** ms;
    if (Math.abs(speed) < 0.03 || (Math.abs(left - row.scrollLeft) > 2 && row.scrollLeft === was)) stop(); else frame = requestAnimationFrame(glide(now));
  };
  const press = (e) => {
    stop(); moved = false;
    if (e.pointerType !== 'mouse' || e.button || row.scrollWidth <= row.clientWidth) return;
    down = true; from = last = e.clientX; left = row.scrollLeft; speed = 0; when = e.timeStamp;
  };
  const pull = (e) => {
    if (!down) return;
    if (!e.buttons) { drop(e); return; }
    if (!moved) { if (Math.abs(e.clientX - from) < 6) return; moved = true; from = last = e.clientX; row.setPointerCapture(e.pointerId); row.classList.add('pulled'); }
    const ms = Math.max(1, e.timeStamp - when); speed = speed * 0.6 + (e.clientX - last) / ms * 0.4; last = e.clientX; when = e.timeStamp;
    row.scrollLeft = left - (e.clientX - from);
  };
  const drop = (e) => {
    if (!down) return;
    down = false;
    if (!moved) return;
    left = row.scrollLeft; setTimeout(() => { moved = false; });
    // Held still before it was let go: it stays there.
    if (calm.matches || e.timeStamp - when > 80) stop(); else frame = requestAnimationFrame(glide(performance.now()));
  };
  const click = (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } };
  const own = (e) => e.preventDefault(); // the browser would pull the link or the picture itself
  const all = { pointerdown: press, pointermove: pull, pointerup: drop, pointercancel: drop, wheel: stop, dragstart: own };
  for (const [name, f] of Object.entries(all)) row.addEventListener(name, f, { passive: name === 'wheel' });
  row.addEventListener('click', click, true);
  return () => { stop(); for (const [name, f] of Object.entries(all)) row.removeEventListener(name, f); row.removeEventListener('click', click, true); };
};
