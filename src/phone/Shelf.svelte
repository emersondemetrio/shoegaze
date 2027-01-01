<script>
  // A row of covers that moves sideways. A cover plays, a name opens.
  import Tile from '../lib/Tile.svelte';
  import { drag } from '../lib/drag.js';
  let { name, lists, round, icon, player, play } = $props();
</script>

{#if lists.length}<h3>{name}</h3>
<div class={['shelf', { round }]} {@attach drag}>{#each lists as p (p.n)}<Tile list={p} icon={icon?.(p)} {player} {play} />{/each}</div>{/if}
