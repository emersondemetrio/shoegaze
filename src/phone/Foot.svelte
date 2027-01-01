<script>
  // Always there: the places to go, and the record that plays in the middle. Over them the small player, except under the big one.
  import Cover from '../lib/Cover.svelte';
  import Button from '../lib/Button.svelte';
  import Round from '../lib/Round.svelte';
  import Play from '../lib/Play.svelte';
  import Act from '../lib/Act.svelte';
  import Away from '../lib/Away.svelte';
  let { song, player, play, turn, open, leave, at, big = false } = $props();
  const TABS = [['', 'home', 'Home'], ['search', 'find', 'Search'], ['records', 'disc', 'Records'], ['library', 'lib', 'Playlists, Bands and Compilations'], ['art', 'pedal', 'Shoegaze Yourself']];
</script>

<div id="foot" class="pn">
  {#if !big}<div id="mini" role="region" aria-label="Player">
    <Cover class="glow" {song} size={40} aria-hidden="true" />
    <Button plain class="main" aria-label="Open the player: {song.title}, {song.name}" onclick={open}><span class="c"><Cover {song} /></span><span class="n"><b>{song.title}</b>{#if player.away}<small><Away {player} says="short" /></small>{:else}<small>{song.name}</small>{/if}</span></Button>
    <Act what="star" {song} of={song.title} />
    <Play small class="mp" waiting={player.status === 'loading'} live={player.going} onclick={play} />
    <Round icon="next" aria-label="Next Song" onclick={() => turn(1)} />
    <u><i style:width="{player.length ? player.time / player.length * 100 : 0}%"></i></u>
  </div>{/if}
  <nav aria-label="Pages">{#each TABS as [to, name, says] (to)}<Round lamp="page" on={at === to} icon={name} href={to || './'} aria-label={says} aria-current={at === to ? 'page' : undefined} onclick={to === 'records' && big ? (e) => { e.preventDefault(); e.stopPropagation(); leave(); } : undefined} />{/each}</nav>
</div>
