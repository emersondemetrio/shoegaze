<script>
  // How does this song feel? One song can have more than one mood.
  import Icon from './Icon.svelte';
  import { MOODS, moodsOf, toggleMood } from './marks.svelte.js';
  let box, song = $state.raw(null);
  export function open(s) { song = s; box.showModal(); }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog id="mood" bind:this={box} aria-labelledby="mood-h" onclick={(e) => { if (e.target === box) box.close(); }}>
  {#if song}
    <h2 id="mood-h">{song.name}</h2>
    <p>{song.title}</p>
    <div class="moods">{#each MOODS as m (m)}<button class={m} aria-pressed={moodsOf(song).includes(m)} onclick={() => toggleMood(song, m)}>{m}</button>{/each}</div>
  {/if}
  <button id="mood-close" aria-label="Close" onclick={() => box.close()}><Icon name="close" /></button>
</dialog>
