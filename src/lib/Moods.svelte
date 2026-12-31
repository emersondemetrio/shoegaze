<script>
  // The moods of a song, on and off. big: with a round picture, for a finger.
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import { title } from './words.js';
  import { MOODS, moodsOf, toggleMood } from './marks.svelte.js';
  let { song, big = false } = $props();
</script>

<div class={big ? 'grid feel' : 'chips moods'}>{#each MOODS as m (m)}{@const on = moodsOf(song).includes(m)}<Button plain class={[big ? '' : m, { set: big && on }]} aria-pressed={on} onclick={() => toggleMood(song, m)}>{#if big}<i class={m}>{#if on}<Icon name="check" />{/if}</i>{/if}{title(m)}</Button>{/each}</div>
