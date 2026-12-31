<script>
  // Always there: the small player, and the four places to go.
  import Icon from '../lib/Icon.svelte';
  import { loved, toggleStar } from '../lib/marks.svelte.js';
  import { cover } from '../lib/covers.js';
  let { song, player, play, turn, open, at } = $props();
  const TABS = [['', 'home', 'Home'], ['search', 'find', 'Search'], ['library', 'lib', 'Playlists, bands and compilations'], ['art', 'art', 'Shoegaze yourself']];
</script>

<div id="foot" class="pn">
  <div id="mini" role="region" aria-label="Player">
    <canvas class="glow" width="40" height="40" aria-hidden="true" {@attach cover(song.artist)}></canvas>
    <button class="main" aria-label="Open the player: {song.title}, {song.name}" onclick={open}><span class="c"><canvas width="60" height="60" {@attach cover(song.artist)}></canvas></span><span class="n"><b>{song.title}</b><small>{song.name}</small></span></button>
    <button class="i" aria-label="Favorite: {song.title}" aria-pressed={!!loved(song)} onclick={() => toggleStar(song)}><Icon name={loved(song) ? 'starred' : 'star'} /></button>
    <button class={['i', 'mp', { waiting: player.status === 'loading' }]} aria-label={player.going ? 'Pause' : 'Play'} onclick={play}><Icon name={player.going ? 'pause' : 'go'} /></button>
    <button class="i" aria-label="Next song" onclick={() => turn(1)}><Icon name="next" /></button>
    <u><i style:width="{player.length ? player.time / player.length * 100 : 0}%"></i></u>
  </div>
  <nav aria-label="Pages">{#each TABS as [to, name, says] (to)}<a href={to || './'} aria-label={says} aria-current={at === to ? 'page' : undefined}><Icon {name} /></a>{/each}</nav>
</div>
