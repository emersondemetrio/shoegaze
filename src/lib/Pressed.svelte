<script>
  // The vinyl itself, in the colors of a mood: its sky, two smears in the grooves, grain and shine. It fills what it is in, which sets --s, its size.
  // "any" takes the colors of the site, "yolo" keeps its own picture.
  import { dusk } from './skies.js';
  import { colors } from './colors.svelte.js';
  import yolo from './yolo.jpg';
  let { of } = $props();
  const sky = (canvas) => {
    void colors.name;
    const mood = of === 'any' ? undefined : of;
    const job = (window.requestIdleCallback || setTimeout)(() => dusk(canvas, mood, mood ? 2 : 6, 0, canvas.height, true), { timeout: 400 });
    return () => (window.cancelIdleCallback || clearTimeout)(job);
  };
</script>

<span class="turn2" data-of={of}>{#if of === 'yolo'}<img src={yolo} alt="" />{:else}<canvas width="120" height="80" {@attach sky}></canvas>{/if}<i></i></span>
<span class="shine"></span>
