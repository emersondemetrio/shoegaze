<script>
  // A record in its sleeve. The sleeve plays. While it plays, the record comes out and turns.
  import Cover from '../lib/Cover.svelte';
  import Button from '../lib/Button.svelte';
  import Icon from '../lib/Icon.svelte';
  import Play from '../lib/Play.svelte';
  import Pressed from '../lib/Pressed.svelte';
  import { cover } from '../lib/covers.js';
  import { tones } from '../lib/skies.js';
  import { colors } from '../lib/colors.svelte.js';
  import { songLook, bandLook } from '../lib/looks.svelte.js';
  let { name, paint, song, band, live, play, small, next, skip, mood } = $props(); // song, band: the cover is in the colors of that one. mood: the record is in its colors. paint: what the cover is made from. next: the cover behind it
  const label = $derived(tones(paint, false, song ? songLook(song) : band && bandLook(band))[2].map(Math.round));
  // With Auto on, the record that plays is in the colors of the site, like everything else.
  const tint = $derived(colors.auto && live ? 'any' : mood);
</script>

<div class={['sleeve2', { small, live }]}>
  <Play class="front" {live} of={name} onclick={play}>{#snippet children(icon)}<Cover of={paint} {song} {band} size={180} />{#if !small}<b>{name}</b>{/if}<i><Icon name={icon} /></i>{/snippet}</Play>
  <a class={['vinyl', { tinted: tint }]} href="records" title="Records" aria-label="Records" style:--label="rgb({label})">{#if tint}<Pressed of={tint} />{/if}</a>
  {#if next}<Button plain class="behind" title="Next Song" aria-label="Next Song: {next.title}" onclick={skip}><Cover song={next} size={96} /></Button>{/if}
</div>
