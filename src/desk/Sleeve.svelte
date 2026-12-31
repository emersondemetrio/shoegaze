<script>
  // A record in its sleeve. The sleeve plays. While it plays, the record comes out and turns.
  import Icon from '../lib/Icon.svelte';
  import Play from '../lib/Play.svelte';
  import Pressed from '../lib/Pressed.svelte';
  import { cover } from '../lib/covers.js';
  import { tones, seed } from '../lib/skies.js';
  let { name, paint, live, play, small, next, skip, mood } = $props(); // mood: the record is in its colors. paint: what the cover is made from. next: the cover behind it
  const label = $derived(tones(seed(paint))[2].map(Math.round));
</script>

<div class={['sleeve2', { small, live }]}>
  <Play class="front" {live} of={name} onclick={play}>{#snippet children(icon)}<canvas width="180" height="180" {@attach cover(paint)}></canvas>{#if !small}<b>{name}</b>{/if}<i><Icon name={icon} /></i>{/snippet}</Play>
  <a class={['vinyl', { tinted: mood }]} href="records" title="records" aria-label="Records" style:--label="rgb({label})">{#if mood}<Pressed of={mood} />{/if}</a>
  {#if next}<button class="behind" title="next" aria-label="Next song: {next.title}" onclick={skip}><canvas width="96" height="96" {@attach cover(next.artist)}></canvas></button>{/if}
</div>
