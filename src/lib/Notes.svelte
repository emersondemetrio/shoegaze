<script>
  // Liner notes, on the page of who wrote them: the song or the band, and how the story begins. It goes on at the song.
  import Cover from './Cover.svelte';
  import Button from './Button.svelte';
  import { songLink } from './catalog.js';
  let { notes } = $props(); // [{ song, band, text }], the latest first
  let all = $state(false);
  const shown = $derived(all ? notes : notes.slice(0, 6));
  const begins = (text) => text.split(/\n\s*\n/)[0];
</script>

{#if notes.length}<h3>Liner Notes</h3>
<div class="notes">{#each shown as x (x.about)}<a href={x.band ? x.band.n : songLink(x.song)}><Cover song={x.song} size={90} aria-hidden="true" /><span><b>{x.band ? x.band.name : x.song.title}</b>{#if !x.band}<small>{x.song.name}</small>{/if}<q>{begins(x.text)}</q></span></a>{/each}</div>
{#if !all && notes.length > shown.length}<div class="chips"><Button onclick={() => { all = true; }}>{notes.length - shown.length} More</Button></div>{/if}{/if}
