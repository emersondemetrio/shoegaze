<script>
  // A to Z: <Letters {letters} bind:letter />
  import Button from './Button.svelte';
  let { letters, letter = $bindable(), pick } = $props();
</script>

<nav id="letters" aria-label="Letters">{#each letters as l (l)}<Button plain aria-current={l === letter || undefined} aria-label={l === '#' ? 'Other letters' : l} onclick={() => { letter = l; pick?.(l); }}>{l}</Button>{/each}</nav>
