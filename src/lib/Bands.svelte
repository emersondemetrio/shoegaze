<script module>
  // The way back from a band leads to the letter you were on.
  let last = 'A';
</script>
<script>
  // Every band, one letter at a time.
  import Top from './Top.svelte';
  import Tile from './Tile.svelte';
  let { bands, player, playList, keep } = $props();
  const letters = $derived([...new Set(bands.map((a) => a.songs[0].letter))]);
  let letter = $state(last);
  const shown = $derived(bands.filter((a) => a.songs[0].letter === letter));
</script>

<Top name="All bands" {keep}>{#snippet sub()}{bands.length.toLocaleString('en')} bands. every one has a page{/snippet}</Top>
<main class="body">
  <nav id="letters" aria-label="Letters">{#each letters as l (l)}<button aria-current={l === letter || undefined} aria-label={l === '#' ? 'Other letters' : l} onclick={() => { letter = last = l; }}>{l}</button>{/each}</nav>
  <div class="tiles round">{#each shown as a (a.n)}<Tile list={a} {player} play={playList} />{/each}</div>
</main>
