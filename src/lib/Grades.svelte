<script>
  // 1 to 10. The grade it has takes it away.
  import Button from './Button.svelte';
  import { gradeOf, setGrade } from './marks.svelte.js';
  let { song, after, class: look = 'chips grades' } = $props();
</script>

<div class={look}>{#each { length: 10 }, i}{@const on = gradeOf(song) === i + 1}<Button plain class={{ set: on }} aria-pressed={on} onclick={() => { setGrade(song, on ? 0 : i + 1); after?.(); }}>{i + 1}</Button>{/each}</div>
