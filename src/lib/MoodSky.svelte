<script>
  // A small still piece of the sky of a mood. "any" takes the colors of the site, "yolo" keeps its own picture.
  import { dusk, paint } from './skies.js';
  import { colors } from './colors.svelte.js';
  import yolo from './yolo.jpg';
  let { of } = $props();
  // Dreamy is not under the sky, it is up in the clouds: the same ones as on its cover.
  const sky = (canvas) => {
    void colors.name;
    const mood = of === 'any' ? undefined : of;
    const job = (window.requestIdleCallback || setTimeout)(() => mood === 'dreamy' ? paint(canvas, 'list dreamy') : dusk(canvas, mood, mood ? 2 : 6, 0, canvas.height, true), { timeout: 400 });
    return () => (window.cancelIdleCallback || clearTimeout)(job);
  };
</script>

{#if of === 'yolo'}<img src={yolo} alt="" />{:else}<canvas width="150" height={of === 'dreamy' ? 150 : 80} {@attach sky}></canvas>{/if}
