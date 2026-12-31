<script module>
  let last = 'A'; // the way back from a band leads to the letter you were on
</script>
<script>
  // Every playlist, every band, every compilation. A cover plays, a name opens.
  import Letters from '../lib/Letters.svelte';
  import Round from '../lib/Round.svelte';
  import Top from '../lib/Top.svelte';
  import Tile from '../lib/Tile.svelte';
  let { tab, lists, icon, every, volumes, player, playList, make, tofind, keep } = $props(); // tab: 'library', 'bands', 'compilations'
  const TABS = [['library', 'lib', 'Playlists'], ['bands', 'people', 'Bands'], ['compilations', 'disc', 'Compilations'], ['all', 'list', 'All Songs']];
  const NAMES = { library: 'Playlists', bands: 'Bands', compilations: 'Compilations' };
  const letterOf = (a) => a.songs[0].letter;
  const letters = $derived([...new Set(every.map(letterOf))]);
  let letter = $state(last);
  const shown = $derived(tab === 'library' ? lists : tab === 'bands' ? every.filter((a) => letterOf(a) === letter) : [...volumes].reverse());
</script>

<Top name={NAMES[tab]} {keep}>
  {#snippet go()}
    {#each TABS as [at, name, says] (at)}<Round lamp="page" on={at === tab} icon={name} href={at} title={says} aria-label={says} aria-current={at === tab ? 'page' : undefined} />{/each}
    <Round icon="plus" title="New Playlist" aria-label="New Playlist" onclick={make} />
  {/snippet}
</Top>
<main class="body">
  {#if tab === 'bands'}<Letters {letters} bind:letter pick={(l) => { last = l; }} />{/if}
  <div class={['tiles', { round: tab === 'bands' }]}>{#each shown as p (p.n)}<Tile list={p} icon={icon(p)} {player} play={playList} />{/each}</div>
  {#if tab === 'library' && tofind}<p class="more"><a href="to-find">{tofind} Songs to Find</a></p>{/if}
</main>
