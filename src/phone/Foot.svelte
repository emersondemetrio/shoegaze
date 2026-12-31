<script>
  // Always there: the small player, and the four places to go.
  import Cover from '../lib/Cover.svelte';
  import Button from '../lib/Button.svelte';
  import Round from '../lib/Round.svelte';
  import Icon from '../lib/Icon.svelte';
  import Play from '../lib/Play.svelte';
  import Act from '../lib/Act.svelte';
  let { song, player, play, turn, open, at } = $props();
  const TABS = [['', 'home', 'Home'], ['search', 'find', 'Search'], ['library', 'lib', 'Playlists, bands and compilations'], ['art', 'art', 'Shoegaze yourself']];
</script>

<div id="foot" class="pn">
  <div id="mini" role="region" aria-label="Player">
    <Cover class="glow" of={song.artist} size={40} aria-hidden="true" />
    <Button plain class="main" aria-label="Open the player: {song.title}, {song.name}" onclick={open}><span class="c"><Cover of={song.artist} /></span><span class="n"><b>{song.title}</b><small>{song.name}</small></span></Button>
    <Act what="star" {song} of={song.title} />
    <Play small class="mp" waiting={player.status === 'loading'} live={player.going} onclick={play} />
    <Round icon="next" aria-label="Next song" onclick={() => turn(1)} />
    <u><i style:width="{player.length ? player.time / player.length * 100 : 0}%"></i></u>
  </div>
  <nav aria-label="Pages">{#each TABS as [to, name, says] (to)}<a href={to || './'} aria-label={says} aria-current={at === to ? 'page' : undefined}><Icon {name} /></a>{/each}</nav>
</div>
