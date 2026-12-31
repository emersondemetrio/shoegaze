<script>
  // The moods of a song, on and off. big: as pictures of their sky, in the box.
  import Button from './Button.svelte';
  import MoodSky from './MoodSky.svelte';
  import Icon from './Icon.svelte';
  import { title } from './words.js';
  import { MOODS, moodsOf, toggleMood } from './marks.svelte.js';
  let { song, big = false } = $props();
</script>

{#if big}<div class="skies">{#each MOODS as m (m)}{@const on = moodsOf(song).includes(m)}<Button plain class={{ set: on }} aria-pressed={on} onclick={() => toggleMood(song, m)}><MoodSky of={m} /><b>{title(m)}</b>{#if on}<Icon name="check" />{/if}</Button>{/each}</div>
{:else}<div class="chips moods">{#each MOODS as m (m)}<Button plain class={m} aria-pressed={moodsOf(song).includes(m)} onclick={() => toggleMood(song, m)}>{title(m)}</Button>{/each}</div>{/if}
