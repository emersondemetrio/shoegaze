<script module>
  let last = 'A'; // the way back from a band leads to the letter you were on
</script>
<script>
  // Every playlist, every band, every compilation. A name opens, the button plays.
  import Icon from '../lib/Icon.svelte';
  import { cover } from '../lib/covers.js';
  import { skyline } from './skyline.js';
  let { tab, lists, icon, every, volumes, player, playList, make, count, tofind } = $props(); // tab: 'library', 'bands', 'compilations'
  const TABS = [['library', 'lib', 'Playlists'], ['bands', 'people', 'Bands'], ['compilations', 'disc', 'Compilations']];
  const letterOf = (a) => a.songs[0].letter;
  const letters = $derived([...new Set(every.map(letterOf))]);
  let letter = $state(last);
  const shown = $derived(tab === 'library' ? lists : tab === 'bands' ? every.filter((a) => letterOf(a) === letter) : [...volumes].reverse());
  const songs = (n) => `${n.toLocaleString('en')} ${n === 1 ? 'song' : 'songs'}`;
</script>

<div class="pn library">
  <section class="hero" {@attach skyline}>
    <div class="head"><h2>{TABS.find(([t]) => t === tab)[2]}</h2><button class="i" aria-label="New playlist" onclick={make}><Icon name="plus" /></button></div>
    <nav class="tabs3">{#each TABS as [at, name, says] (at)}<a href="#{at}" aria-label={says} aria-current={at === tab || undefined}><Icon {name} /></a>{/each}</nav>
  </section>
  {#if tab === 'bands'}<nav id="letters" aria-label="Letters">{#each letters as l (l)}<button aria-current={l === letter || undefined} aria-label={l === '#' ? 'Other letters' : l} onclick={() => { letter = last = l; }}>{l}</button>{/each}</nav>{/if}
  {#each shown as p (p.n)}
    {@const on = player.list === p && !!player.song}{@const live = on && player.going}
    <div class={['prow', { here: on }]}>
      <a class="main" href="#{p.n}"><span class={['c', { round: p.artist }]}><canvas width="60" height="60" {@attach cover(p.artist ? p.songs[0].artist : 'list ' + (p.was || p.n))}></canvas>{#if icon(p)}<Icon name={icon(p)} />{/if}</span><span class="n"><b>{p.name}</b><small>{p.songs.length ? songs(p.songs.length) : 'nothing yet'}</small></span></a>
      {#if p.songs.length}<button class="i" aria-label="{live ? 'Pause' : 'Play'} {p.name}" onclick={() => playList(p)}><Icon name={live ? 'pause' : 'go'} /></button>{/if}
    </div>
  {/each}
  {#if tab === 'library'}
    <div class="prow"><a class="main" href="#all"><span class="c"><canvas width="60" height="60" {@attach cover('list all')}></canvas><b>A</b></span><span class="n"><b>All songs</b><small>{songs(count)}</small></span></a></div>
    {#if tofind}<div class="prow"><a class="main" href="#to-find"><span class="c"><canvas width="60" height="60" {@attach cover('list to-find')}></canvas><Icon name="find" /></span><span class="n"><b>Songs to find</b><small>{songs(tofind)}</small></span></a></div>{/if}
  {/if}
</div>
