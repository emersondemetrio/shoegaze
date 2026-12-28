<script>
  // The star and the grade of one song.
  import Icon from './Icon.svelte';
  import { loved, gradeOf, toggleStar } from './marks.svelte.js';
  let { song, rate } = $props();
  const what = $derived(`${song.name}, ${song.title}`);
  const grade = $derived(gradeOf(song));
</script>

<button class="star" title="favorite" aria-label="Favorite: {what}" aria-pressed={!!loved(song)} onclick={() => toggleStar(song)}><Icon name={loved(song) ? 'starred' : 'star'} /></button>
<button class={["grade", { set: grade }]} title="grade" aria-label="{grade ? `Grade ${grade} of 10` : 'Grade'}: {what}" onclick={() => rate(song)}>{#if grade}{grade}{:else}<Icon name="rank" />{/if}</button>
