<script module>
  let last = 'A'; // the way back from a band leads to the letter you were on
</script>
<script>
  // Every playlist, every band, every compilation. A cover plays, a name opens.
  import Letters from '../lib/Letters.svelte';
  import Tabs from './Tabs.svelte';
  import Top from '../lib/Top.svelte';
  import Tile from '../lib/Tile.svelte';
  let { tab, lists, icon, every, volumes, player, playList, make, tofind, keep } = $props(); // tab: 'library', 'bands', 'compilations'
  const NAMES = { library: 'Playlists', bands: 'Bands', compilations: 'Compilations' };
  const letterOf = (a) => a.songs[0].letter;
  const letters = $derived([...new Set(every.map(letterOf))]);
  let letter = $state(last);
  const shown = $derived(tab === 'library' ? lists : tab === 'bands' ? every.filter((a) => letterOf(a) === letter) : [...volumes].reverse());
</script>

<Top name={NAMES[tab]} {keep}>
  {#snippet go()}<Tabs at={tab} {make} />{/snippet}
</Top>
<main class="body">
  {#if tab === 'bands'}<Letters {letters} bind:letter pick={(l) => { last = l; }} />{/if}
  <div class={['tiles', { round: tab === 'bands' }]}>{#each shown as p (p.n)}<Tile list={p} icon={icon(p)} {player} play={playList} />{/each}</div>
  {#if tab === 'library' && tofind}<p class="more"><a href="to-find">{tofind} Songs to Find</a></p>{/if}
</main>
