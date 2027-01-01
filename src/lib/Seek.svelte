<script>
  // Where the song is: a line, and a pick on it that points where it goes. held: the spot under your finger while you drag, nothing is played there yet.
  // The light around it goes with the colors of the site (lights.svelte.js).
  import { untrack } from 'svelte';
  import { colors } from './colors.svelte.js';
  import { lights, lightOf, paint, plain, HIGH } from './lights.svelte.js';
  let { player, held = $bindable(null) } = $props();
  const at = $derived(held ?? player.time);
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const kind = $derived(lightOf(colors.name, player.song?.name));
  const calm = matchMedia('(prefers-reduced-motion:reduce)');

  // It is drawn 24 times a second while the song plays. Paused, it gets dim and then nothing is drawn.
  function shine(canvas) {
    const g = canvas.getContext('2d');
    let kinds = untrack(() => [[kind, 1]]), e = untrack(() => (player.going ? 1 : 0)), t = 40, last = 0, next = 0, W = 0, C = {}, read = 0, until = 0;
    const loop = (now) => {
      next = 0;
      if (now - last > 40) {
        const d = Math.min(0.1, (now - last) / 1000), r = Math.min(2, devicePixelRatio || 1), to = player.going ? 1 : 0;
        last = now; e += (to - e) * Math.min(1, d * 1.3); if (Math.abs(to - e) < 0.01) e = to;
        if (!calm.matches) t += d * e;
        // The colors melt from one song to the next, so they are read again and again.
        if (now > read) { const s = getComputedStyle(canvas); for (const k of ['ink', 'glow', 'k2', 'k3', 'j2', 'j3', 'pink']) C[k] = rgb(s.getPropertyValue('--' + k)); read = now + 250; }
        kinds = kinds.map(([k, much]) => [k, Math.max(0, Math.min(1, much + (k === kind ? d : -d) / (calm.matches ? 0.01 : 1.8)))]).filter(([k, much]) => much || k === kind);
        if (!kinds.some(([k]) => k === kind)) kinds.push([kind, 0]);
        if (canvas.width !== Math.round(W * r)) { canvas.width = Math.round(W * r); canvas.height = HIGH * r; }
        if (W && player.length) paint(g, W, r, kinds, 13 + (W - 26) * Math.min(1, Math.round(at) / player.length), t, C, e);
        else if (W) { g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, HIGH); plain(g, W); }
      }
      if (e || player.going || kinds.length > 1 || kinds[0][1] < 1 || performance.now() < until) wake();
    };
    const wake = () => { next ||= requestAnimationFrame(loop); };
    const size = new ResizeObserver(() => { W = canvas.clientWidth; until = performance.now() + 200; wake(); });
    size.observe(canvas);
    // Anything new wakes it up. New colors take a while to melt.
    $effect(() => { void [player.going, player.length, at, kind]; until = Math.max(until, performance.now() + 200); wake(); });
    $effect(() => { void colors.name; until = performance.now() + 3200; wake(); });
    return () => { size.disconnect(); cancelAnimationFrame(next); next = 1; };
  }
  function rgb(c) {
    c = c.trim();
    if (c[0] === '#') return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join();
    return (c.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(Math.round).join();
  }
</script>

<div class={['along', { lit: lights.on }]}>
  {#if lights.on}<canvas class="light" {@attach shine} aria-hidden="true"></canvas>{/if}
  <input class="seek" type="range" aria-label="Place in the Song" aria-valuetext={clock(at)} min="0" max={player.length || 1} step="1" value={at} disabled={!player.length} style:--n={player.length ? Math.min(1, at / player.length) : 0}
    oninput={(e) => { held = Number(e.target.value); }} onchange={(e) => { player.seek(Number(e.target.value)); held = null; }} />
</div>
