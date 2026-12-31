<script>
  import { paint } from './skies.js';
  import { colors } from './colors.svelte.js';
  // While play similar is on, a rabbit wanders behind the page. Every 27 seconds it picks another place not far away, and takes all of them to get there.
  // Now and then it fades out on the way, and comes back somewhere else. Nothing says so, and nothing can be clicked.
  const STEP = 27000;
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const between = (a, b) => a + Math.random() * (b - a), within = (v, a, b) => Math.max(a, Math.min(b, v));
  const anywhere = () => ({ x: between(8, 92), y: between(12, 85), turn: between(-25, 25), size: between(0.6, 1.7), seen: 0 });
  // The next place: up to a fifth of the window away. With less motion it stays where it is, and only fades.
  const near = (p) => still.matches ? { ...p } : { x: within(p.x + between(-20, 20), 8, 92), y: within(p.y + between(-20, 20), 12, 85), turn: within(p.turn + between(-10, 10), -25, 25), size: within(p.size * between(0.85, 1.18), 0.6, 1.7) };
  const frame = (p) => ({ opacity: p.seen, transform: `translate(${p.x}vw,${p.y}vh) rotate(${p.turn}deg) scale(${p.size})` });

  // It is painted like a record cover, in the colors that are on.
  const coat = $derived.by(() => { void colors.name; const cv = document.createElement('canvas'); cv.width = cv.height = 120; paint(cv, 'rabbit' + Math.random(), true); return cv.toDataURL(); });

  function wander(box) {
    let here = anywhere(), move, stopped = false;
    const next = () => {
      if (stopped) return;
      if (!here.seen) here = anywhere();
      const there = { ...near(here), seen: Math.random() < 0.3 ? 0 : between(0.55, 1) }, last = move;
      move = box.animate([frame(here), frame(there)], { duration: STEP, easing: 'ease-in-out', fill: 'forwards' });
      last?.cancel();
      move.onfinish = () => { here = there; next(); };
    };
    next();
    return () => { stopped = true; move?.cancel(); };
  }
</script>

<div class="rabbit" aria-hidden="true"><div {@attach wander}>
  <!-- Two echoes that slid apart, and the rabbit itself, smeared sideways with grain in it. -->
  <svg viewBox="0 0 200 264">
    <defs>
      <path id="hare" d="M100 262C52 262 26 236 28 200C30 168 48 148 68 138C50 104 36 58 44 26C49 6 66 4 76 24C88 50 92 92 94 130C98 129 102 129 106 130C108 92 116 52 130 28C141 9 157 14 159 34C162 66 148 106 132 138C152 148 170 168 172 200C174 236 148 262 100 262Z" />
      <mask id="face"><use href="#hare" fill="#fff" /><g fill="none" stroke="#000" stroke-linecap="round" opacity=".85"><path d="M59 36C60 66 70 98 80 122M144 42C142 70 132 100 121 122" stroke-width="13" /><path d="M72 188v5M128 188v5" stroke-width="19" /><path d="M95 214h10M100 216v10M100 226q-9 9-17 2M100 226q9 9 17 2" stroke-width="7" /></g></mask>
      <filter id="far" x="-60%" y="-20%" width="220%" height="140%"><feGaussianBlur stdDeviation="20 3.5" /></filter>
      <filter id="fuzz" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="5.5 1.6" result="soft" /><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="11" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .92  0 0 0 .55 -.17" /><feComposite in2="soft" operator="in" /><feMerge><feMergeNode in="soft" /><feMergeNode /></feMerge></filter>
    </defs>
    <use href="#hare" class="one" x="-36" y="5" filter="url(#far)" />
    <use href="#hare" class="two" x="36" y="-5" filter="url(#far)" />
    <g filter="url(#fuzz)"><image href={coat} width="200" height="264" preserveAspectRatio="none" mask="url(#face)" /></g>
  </svg>
</div></div>

<style>
  .rabbit{--tall:42vmin;position:fixed;z-index:-1;inset:0;overflow:hidden;pointer-events:none}
  .rabbit div{position:absolute;left:0;top:0;width:0;height:0;opacity:0;will-change:transform,opacity}
  svg{position:absolute;height:var(--tall);width:auto;translate:-50% -50%;overflow:visible;opacity:.45}
  .one{fill:rgb(var(--g1));opacity:.9}.two{fill:rgb(var(--g2));opacity:.9}
  @media(max-width:700px){.rabbit{--tall:62vmin}}
</style>
