<script>
  import { fade } from 'svelte/transition';
  import { paint } from './skies.js';
  import { colors } from './colors.svelte.js';
  // While play similar is on and a song plays, a rabbit runs through the back of the page now and then: a photo of it that took too long.
  // Nothing says so, and nothing can be clicked.
  let { going } = $props();
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const between = (a, b) => a + Math.random() * (b - a);

  // Every 10 seconds for a minute, every 20 seconds for five more, and then once in every minute, at any moment of it.
  function nextAfter(t) {
    if (t < 60) return t + 10;
    if (t < 360) return t + 20;
    const minute = (Math.floor(t / 60) + 1) * 60;
    return Math.max(t + 10, Math.floor(minute + between(0, 60)));
  }

  // It is painted like a record cover, in the colors that are on.
  const coat = $derived.by(() => { void colors.name; const cv = document.createElement('canvas'); cv.width = cv.height = 120; paint(cv, 'rabbit' + Math.random(), true); return cv.toDataURL(); });

  // One hop: a short push from the ground, bunched up, and then a flight, stretched out. A flight is a parabola, and the body points where it goes.
  const PUSH = 0.24, HOP = 580, STEPS = 14;
  function pose(k) {
    if (k < PUSH) { const u = Math.sin((k / PUSH) * Math.PI); return { up: 0, tip: 11 - (k / PUSH) * 24, wide: 1 - u * 0.05, tall: 1 - u * 0.09, long: k / PUSH < 0.5 ? 0.25 * (1 - 2 * k / PUSH) : 0.5 * (2 * k / PUSH - 1) }; }
    const f = (k - PUSH) / (1 - PUSH);
    return { up: 4 * f * (1 - f), tip: -13 + 24 * f, wide: 1 + Math.sin(f * Math.PI) * 0.06, tall: 1 - Math.sin(f * Math.PI) * 0.03, long: f < 0.3 ? 0.5 + f / 0.6 : f < 0.65 ? 1 : 1 - (f - 0.65) / 0.35 * 0.75 };
  }

  // From outside the page, through any place of it, and out on the other side, in any direction. It never runs on its back.
  function run(box) {
    const W = innerWidth, H = innerHeight, [far, near] = box.querySelectorAll('g.pose'), size = between(0.75, 1.3), body = box.firstElementChild.getBoundingClientRect().width * size;
    const x = between(0.15, 0.85) * W, y = between(0.2, 0.8) * H;
    if (still.matches) { box.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }].map((f) => ({ ...f, transform: `translate(${x}px,${y}px) scale(${size})` })), 8000); return; }
    const left = Math.random() < 0.5 ? -1 : 1, slope = between(-55, 55) * Math.PI / 180, cx = Math.cos(slope) * left, cy = Math.sin(slope);
    // How far it is from there to the edges, both ways, and a body more.
    const edge = (sx, sy) => Math.min(sx > 0 ? (W - x) / sx : -x / sx, sy > 0 ? (H - y) / sy : sy < 0 ? -y / sy : Infinity) + body;
    const from = -edge(-cx, -cy), way = edge(cx, cy) - from, stride = body * 1.15, hops = Math.ceil(way / stride), high = body * 0.2;
    const moves = [], stretched = [], bunched = [];
    for (let i = 0; i <= hops * STEPS; i++) {
      const p = pose((i % STEPS) / STEPS), d = from + (i / STEPS) * stride, up = p.up * high;
      moves.push({ transform: `translate(${x + cx * d + Math.sin(slope) * left * up}px,${y + cy * d - Math.cos(slope) * up}px) scaleX(${left}) rotate(${slope * 180 / Math.PI + p.tip}deg) scale(${size * p.wide},${size * p.tall})`, opacity: 1 });
      stretched.push({ opacity: p.long }); bunched.push({ opacity: 1 - p.long });
    }
    const time = hops * HOP;
    box.animate(moves, time); far.animate(stretched, time); near.animate(bunched, time);
  }

  // The clock only counts while there is music and somebody can see the page.
  let box = $state(), t = 0, next = 0;
  $effect(() => {
    if (!going || !box) return;
    const tick = () => { if (document.hidden) return; if (t >= next) { run(box); next = nextAfter(t); } t++; };
    tick();
    const clock = setInterval(tick, 1000);
    return () => clearInterval(clock);
  });
</script>

<div class={['rabbit', { going }]} aria-hidden="true" out:fade={{ duration: 800 }}><div bind:this={box}>
  <!-- Two poses, one over the other. Each is two echoes that slid apart and the rabbit itself, all smeared sideways. -->
  <svg viewBox="-10 0 300 264">
    <defs>
      <g id="hare-0"><path d="M44 146C66 104 128 88 182 104C200 88 226 84 246 98C262 108 270 120 266 126C254 136 238 134 224 132C214 146 204 152 196 156C222 160 250 172 268 190C240 194 202 184 172 168C142 174 116 172 98 168C78 188 46 208 10 214C14 196 36 178 52 164C44 160 40 154 44 146Z" /><path d="M206 96C178 92 150 76 138 52C168 50 200 66 220 88ZM222 90C200 76 184 54 184 30C210 38 230 62 236 90Z" /></g>
      <g id="hare-1"><path d="M70 166C62 118 110 76 168 92C192 84 222 84 244 100C258 110 264 120 260 127C248 136 234 134 222 134C214 148 204 158 192 164C186 182 172 198 146 210C148 196 156 184 160 172C150 177 140 179 130 179C148 188 174 200 192 214C162 218 122 212 98 192C82 186 73 178 70 166Z" /><path d="M202 94C176 88 152 70 142 46C170 46 198 62 216 86ZM218 88C200 72 186 50 188 26C212 36 230 60 232 88Z" /></g>
      <filter id="far" x="-60%" y="-40%" width="220%" height="180%"><feGaussianBlur stdDeviation="34 3" /></filter>
      <filter id="fuzz" x="-30%" y="-20%" width="160%" height="140%"><feGaussianBlur stdDeviation="11 2.5" /></filter>
    </defs>
    {#each [0, 1] as n (n)}
      <mask id="hide-{n}" x="-160" y="-60" width="620" height="400" maskUnits="userSpaceOnUse"><use href="#hare-{n}" fill="#fff" /></mask>
      <g class="pose">
        <use href="#hare-{n}" class="one" x="-44" filter="url(#far)" />
        <use href="#hare-{n}" class="two" x="34" filter="url(#far)" />
        <g filter="url(#fuzz)"><g mask="url(#hide-{n})"><image href={coat} x="-10" width="300" height="264" preserveAspectRatio="none" /><rect x="-10" width="300" height="264" fill="#ffe9e2" opacity=".45" /></g></g>
      </g>
    {/each}
  </svg>
</div></div>

<style>
  .rabbit{--tall:34vmin;position:fixed;z-index:-1;inset:0;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .8s}
  .rabbit.going{opacity:1}
  .rabbit div{position:absolute;left:0;top:0;width:0;height:0;opacity:0;will-change:transform,opacity}
  svg{position:absolute;height:var(--tall);width:auto;translate:-50% -50%;overflow:visible;opacity:.56}
  .pose{will-change:opacity}
  .one{fill:rgb(var(--g1));opacity:.95}.two{fill:rgb(var(--g2));opacity:.95}
  @media(max-width:700px){.rabbit{--tall:46vmin}}
</style>
