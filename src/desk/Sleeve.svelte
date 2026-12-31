<script>
  // A record in its sleeve. The sleeve plays. While it plays, the record comes out and turns.
  import Cover from '../lib/Cover.svelte';
  import Button from '../lib/Button.svelte';
  import Icon from '../lib/Icon.svelte';
  import Play from '../lib/Play.svelte';
  import Pressed from '../lib/Pressed.svelte';
  import { cover } from '../lib/covers.js';
  import { tones, seed } from '../lib/skies.js';
  let { name, paint, live, play, small, next, skip, mood } = $props(); // mood: the record is in its colors. paint: what the cover is made from. next: the cover behind it
  const label = $derived(tones(seed(paint))[2].map(Math.round));
</script>

<div class={['sleeve2', { small, live }]}>
  <Play class="front" {live} of={name} onclick={play}>{#snippet children(icon)}<Cover of={paint} size={180} />{#if !small}<b>{name}</b>{/if}<i><Icon name={icon} /></i>{/snippet}</Play>
  <a class={['vinyl', { tinted: mood }]} href="records" title="Records" aria-label="Records" style:--label="rgb({label})">{#if mood}<Pressed of={mood} />{/if}</a>
  {#if next}<Button plain class="behind" title="Next Song" aria-label="Next Song: {next.title}" onclick={skip}><Cover of={next.artist} size={96} /></Button>{/if}
</div>
