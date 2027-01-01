<script>
  // The playlists a song or a band is in, as links. The same on both pages.
  let { lists } = $props();
</script>

{#if lists.length}<h3>Playlists</h3><div class="chips">{#each lists as p (p.n)}<a href={p.n}>{p.name}</a>{/each}</div>{/if}
