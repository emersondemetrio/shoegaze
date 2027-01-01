<script>
  // The colors of a look as a round dot. of="auto": a bit of everything.
  import { PALETTES } from './colors.svelte.js';
  let { of } = $props();
  const some = $derived(of === 'auto' ? ['#ff2f6e', '#ff7a1a', '#ffd76a', '#66d6c0', '#3f7fd0', '#8a4fc8'] : of[0] === '#' ? of.split(' ') : PALETTES.find((p) => p.name === of).four);
</script>

<span class="dot" style:background="conic-gradient({[...some, some[0]].join()})"></span>
