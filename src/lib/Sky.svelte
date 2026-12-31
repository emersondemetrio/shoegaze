<script>
  // The sky drifts forever. It goes by the clock, so a reload or another mood does not start it over.
  // The next one is painted in slices while nothing else happens, then fades in over the old one for 25 seconds, so it costs almost nothing.
  import { fade } from 'svelte/transition';
  import { dusk } from './skies.js';
  import { colors } from './colors.svelte.js';
  let { mood } = $props();
  const STEP = 25000;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');

  function drift(box) {
    const [under, over] = box.children, its = mood;
    let at = Math.max(0, Math.floor((Date.now() - Date.UTC(2026, 11, 1)) / STEP)), row = 0, fading, stopped = false;
    dusk(under, its, at, 0, under.height, calm.matches); // with less motion the clouds stay put, and only the colours change
    const later = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    const next = () => {
      if (stopped) return;
      if (!row) at++;
      dusk(over, its, at, row, Math.min(row + 10, over.height), calm.matches);
      row += 10;
      if (row < over.height) { later(next); return; }
      row = 0;
      fading = over.animate([{ opacity: 0 }, { opacity: 1 }], { duration: STEP, fill: 'forwards' });
      fading.onfinish = () => {
        under.getContext('2d').drawImage(over, 0, 0);
        fading.cancel();
        later(next);
      };
    };
    later(next);
    return () => { stopped = true; fading?.cancel(); };
  }
</script>

{#key mood + colors.name}
  <div class="dusk" transition:fade={{ duration: calm.matches ? 0 : colors.auto ? 2600 : 900 }} {@attach drift}><canvas width="260" height="170"></canvas><canvas width="260" height="170"></canvas></div>
{/key}
