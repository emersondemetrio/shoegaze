<script>
  // A record in its sleeve. The sleeve plays. While it plays, the record comes out and turns.
  import Icon from '../lib/Icon.svelte';
  import { cover } from '../lib/covers.js';
  import { covers, seed } from '../lib/skies.js';
  import { colors } from '../lib/colors.svelte.js';
  let { name, paint, live, play, small, next, skip } = $props(); // paint: what the cover is made from. next: the cover behind it
  const label = $derived((colors.name, covers())[seed(paint) % 7][2]);
</script>

<div class={['sleeve2', { small, live }]}>
  <button class="front" aria-label="{live ? 'Pause' : 'Play'} {name}" onclick={play}><canvas width="180" height="180" {@attach cover(paint)}></canvas>{#if !small}<b>{name}</b>{/if}<i><Icon name={live ? 'pause' : 'go'} /></i></button>
  <a class="vinyl" href="#records" title="records" aria-label="Records" style:--label="rgb({label})"></a>
  {#if next}<button class="behind" title="next" aria-label="Next song: {next.title}" onclick={skip}><canvas width="96" height="96" {@attach cover(next.artist)}></canvas></button>{/if}
</div>
