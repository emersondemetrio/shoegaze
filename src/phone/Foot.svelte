<script>
  // Always there: the small player, and the four places to go.
  import Round from '../lib/Round.svelte';
  import Icon from '../lib/Icon.svelte';
  import Play from '../lib/Play.svelte';
  import Act from '../lib/Act.svelte';
  import { cover } from '../lib/covers.js';
  let { song, player, play, turn, open, at } = $props();
  const TABS = [['', 'home', 'Home'], ['search', 'find', 'Search'], ['library', 'lib', 'Playlists, bands and compilations'], ['art', 'art', 'Shoegaze yourself']];
</script>

<div id="foot" class="pn">
  <div id="mini" role="region" aria-label="Player">
    <canvas class="glow" width="40" height="40" aria-hidden="true" {@attach cover(song.artist)}></canvas>
    <button class="main" aria-label="Open the player: {song.title}, {song.name}" onclick={open}><span class="c"><canvas width="60" height="60" {@attach cover(song.artist)}></canvas></span><span class="n"><b>{song.title}</b><small>{song.name}</small></span></button>
    <Act what="star" {song} of={song.title} />
    <Play class={['i', 'mp', { waiting: player.status === 'loading' }]} live={player.going} onclick={play} />
    <Round icon="next" aria-label="Next song" onclick={() => turn(1)} />
    <u><i style:width="{player.length ? player.time / player.length * 100 : 0}%"></i></u>
  </div>
  <nav aria-label="Pages">{#each TABS as [to, name, says] (to)}<a href={to || './'} aria-label={says} aria-current={at === to ? 'page' : undefined}><Icon {name} /></a>{/each}</nav>
</div>
