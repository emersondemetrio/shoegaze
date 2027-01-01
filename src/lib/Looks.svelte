<script>
  import { drag } from './drag.js';
  // The colors of a song: its cover in each of the looks. big: in the sheet, for a finger.
  // The switch says if the choice is for this song or for all of the band.
  import { untrack } from 'svelte';
  import Button from './Button.svelte';
  import Cover from './Cover.svelte';
  import { title } from './words.js';
  import { PALETTES } from './colors.svelte.js';
  import { songLook, bandLook, pickLook, picked } from './looks.svelte.js';
  let { song, songs = [], big = false } = $props();
  let whole = $state(false);
  const theirs = $derived(songs.filter((s) => s.by === song.by));
  const now = $derived(whole ? bandLook(song) : songLook(song));
  // On a phone they are one long row: it starts at the one that is on.
  const reach = (row) => { const b = untrack(() => row.querySelector('[aria-pressed=true]')); if (b) row.scrollLeft = b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2; };
</script>

<div class={['looks', { big }]}>
  {#if theirs.length > 1 || picked(song, whole)}<div class="for" role="group" aria-label="Which Songs">
    {#if theirs.length > 1}<Button plain aria-pressed={!whole} onclick={() => { whole = false; }}>This Song</Button>
    <Button plain aria-pressed={whole} onclick={() => { whole = true; }}><span>All of {song.name}</span></Button>{/if}
    {#if picked(song, whole)}<Button plain class="undo" onclick={() => pickLook(song, '', whole, whole ? theirs : [])}>Reset</Button>{/if}
  </div>{/if}
  <div class="covers1" role="group" aria-label="Colors" {@attach drag} {@attach reach}>
    {#each PALETTES as p (p.name)}<Button plain aria-pressed={p.name === now} onclick={() => pickLook(song, p.name, whole, theirs)}><Cover of={song.artist} look={p.name} size={90} />{title(p.name)}</Button>{/each}
  </div>
</div>
