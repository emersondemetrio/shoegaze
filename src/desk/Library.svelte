<script module>
  let last = 'A'; // the way back from a band leads to the letter you were on
</script>
<script>
  // Every playlist, every band, every compilation. A cover plays, a name opens.
  import Icon from '../lib/Icon.svelte';
  import Top from '../lib/Top.svelte';
  import Tile from '../lib/Tile.svelte';
  let { tab, lists, icon, every, volumes, player, playList, make, tofind, keep } = $props(); // tab: 'library', 'bands', 'compilations'
  const TABS = [['library', 'lib', 'playlists'], ['bands', 'people', 'bands'], ['compilations', 'disc', 'compilations'], ['all', 'list', 'all songs']];
  const NAMES = { library: 'Playlists', bands: 'Bands', compilations: 'Compilations' };
  const letterOf = (a) => a.songs[0].letter;
  const letters = $derived([...new Set(every.map(letterOf))]);
  let letter = $state(last);
  const shown = $derived(tab === 'library' ? lists : tab === 'bands' ? every.filter((a) => letterOf(a) === letter) : [...volumes].reverse());
</script>

<Top name={NAMES[tab]} {keep}>
  {#snippet go()}
    {#each TABS as [at, name, says] (at)}<a class="btn" href="#{at}" aria-current={at === tab ? 'page' : undefined}><Icon {name} />{says}</a>{/each}
    <button class="only" title="new playlist" aria-label="New playlist" onclick={make}><Icon name="plus" /></button>
  {/snippet}
</Top>
<main class="body">
  {#if tab === 'bands'}<nav id="letters" aria-label="Letters">{#each letters as l (l)}<button aria-current={l === letter || undefined} aria-label={l === '#' ? 'Other letters' : l} onclick={() => { letter = last = l; }}>{l}</button>{/each}</nav>{/if}
  <div class={['tiles', { round: tab === 'bands' }]}>{#each shown as p (p.n)}<Tile list={p} icon={icon(p)} {player} play={playList} />{/each}</div>
  {#if tab === 'library' && tofind}<p class="more"><a href="#to-find">{tofind} songs to find</a></p>{/if}
</main>
