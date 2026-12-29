<script>
  import Icon from './Icon.svelte';
  import Marks from './Marks.svelte';
  import { renegade, forgive } from './marks.svelte.js';
  let { song, number, current, pick, rate } = $props();
</script>

<div class="row">
  <button class="pick" aria-current={current || undefined} onclick={() => pick(song)}>
    {#if number}<i>{number}</i>{/if}
    <div>{song.name}<small>{song.title}</small></div>
  </button>
  {#if renegade(song)}<button class="nope" title="a renegade. press to forgive it" aria-label="Forgive: {song.name}, {song.title}" onclick={() => forgive(song)}><Icon name="noped" /></button>{/if}
  <Marks {song} {rate} />
</div>
