<script>
  import { fade } from 'svelte/transition';
  import { paint } from './skies.js';
  import { colors, PALETTES } from './colors.svelte.js';
  // While play similar is on and a song plays, a rabbit drifts through the back of the page now and then: a photo of it that took too long.
  // Nothing says so, and nothing can be clicked.
  let { going } = $props();
  const RUN = 10; // seconds from nothing to nothing
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const between = (a, b) => a + Math.random() * (b - a);

  // Every 10 seconds for a minute, every 20 seconds for five more, and then once in every minute, at any moment of it.
  function nextAfter(t) {
    if (t < 60) return t + 10;
    if (t < 360) return t + 20;
    const minute = (Math.floor(t / 60) + 1) * 60;
    return Math.max(t + RUN + 1, Math.floor(minute + between(0, 60)));
  }

  // It is painted like a record cover, in the colors that are on.
  const coat = $derived.by(() => { void colors.name; const cv = document.createElement('canvas'); cv.width = cv.height = 120; paint(cv, 'rabbit' + Math.random(), true); return cv.toDataURL(); });

  // Its body goes through the four colors of the look, each time another way.
  const four = $derived(PALETTES.find((p) => p.name === colors.name).four);
  let turn = $state(0);

  // Any place, any direction: it fades in, drifts along a slight curve while it grows a little, and fades out. It never lies on its back.
  function drift(box) {
    turn = between(0, 360);
    const x = between(18, 82), y = between(20, 76), way = between(0, Math.PI * 2), far = still.matches ? 0 : between(14, 20), bend = still.matches ? 0 : between(-5, 5);
    const dx = Math.cos(way) * far, dy = Math.sin(way) * far, left = dx < 0 ? -1 : 1, lean = Math.atan2(dy, Math.abs(dx)) * 14, size = between(0.75, 1.35), frames = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, d = t * 2 - 1, c = Math.cos(d * Math.PI / 2) * bend;
      frames.push({ opacity: Math.sin(t * Math.PI) ** 1.3, transform: `translate(${x + dx * d - Math.sin(way) * c}vw,${y + dy * d + Math.cos(way) * c}vh) scaleX(${left}) rotate(${lean + d * 2}deg) scale(${size * (1 + t * 0.12)})` });
    }
    box.animate(frames, RUN * 1000);
  }

  // The clock only counts while there is music and somebody can see the page.
  let box = $state(), t = 0, next = 0;
  $effect(() => {
    if (!going || !box) return;
    const tick = () => { if (document.hidden) return; if (t >= next) { drift(box); next = nextAfter(t); } t++; };
    tick();
    const clock = setInterval(tick, 1000);
    return () => clearInterval(clock);
  });
</script>

<div class={['rabbit', { going }]} aria-hidden="true" out:fade={{ duration: 800 }}><div bind:this={box}>
  <!-- Two echoes that slid apart, and the rabbit itself, all smeared sideways. -->
  <svg viewBox="-10 0 300 264">
    <defs>
      <g id="hare"><path d="M44 146C66 104 128 88 182 104C200 88 226 84 246 98C262 108 270 120 266 126C254 136 238 134 224 132C214 146 204 152 196 156C222 160 250 172 268 190C240 194 202 184 172 168C142 174 116 172 98 168C78 188 46 208 10 214C14 196 36 178 52 164C44 160 40 154 44 146Z" /><path d="M206 96C178 92 150 76 138 52C168 50 200 66 220 88ZM222 90C200 76 184 54 184 30C210 38 230 62 236 90Z" /></g>
      <mask id="hide" x="-160" y="-60" width="620" height="400" maskUnits="userSpaceOnUse"><use href="#hare" fill="#fff" /></mask>
      <linearGradient id="coat" gradientTransform="rotate({turn} .5 .5)">{#each [0, 1, 2, 3] as n (n)}<stop offset={0.12 + n * 0.25} stop-color="color-mix(in srgb,{four[n]} 82%,#fff)" />{/each}</linearGradient>
      <filter id="far" x="-60%" y="-40%" width="220%" height="180%"><feGaussianBlur stdDeviation="34 3" /></filter>
      <filter id="fuzz" x="-30%" y="-20%" width="160%" height="140%"><feGaussianBlur stdDeviation="11 2.5" /></filter>
    </defs>
    <use href="#hare" class="one" x="-44" filter="url(#far)" />
    <use href="#hare" class="two" x="34" filter="url(#far)" />
    <g filter="url(#fuzz)"><g mask="url(#hide)"><image href={coat} x="-10" width="300" height="264" preserveAspectRatio="none" /><rect x="-10" width="300" height="264" fill="url(#coat)" opacity=".8" /></g></g>
  </svg>
</div></div>

<style>
  .rabbit{--tall:52vmin;position:fixed;z-index:-1;inset:0;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .8s}
  .rabbit.going{opacity:1}
  .rabbit div{position:absolute;left:0;top:0;width:0;height:0;opacity:0;will-change:transform,opacity}
  svg{position:absolute;height:var(--tall);width:auto;translate:-50% -50%;overflow:visible;opacity:.5}
  .one{fill:rgb(var(--g1));opacity:.95}.two{fill:rgb(var(--g2));opacity:.95}
  @media(max-width:700px){.rabbit{--tall:66vmin}}
</style>
