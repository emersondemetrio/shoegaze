<script module>
  let last = 'A'; // the way back from a band leads to the letter you were on
</script>
<script>
  // Every playlist, every band, every compilation. A name opens, the button plays.
  import Line from './Line.svelte';
  import Letters from '../lib/Letters.svelte';
  import Round from '../lib/Round.svelte';
  import Icon from '../lib/Icon.svelte';
  import Play from '../lib/Play.svelte';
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
    <div class="head"><h2>{TABS.find(([t]) => t === tab)[2]}</h2><Round icon="plus" aria-label="New playlist" onclick={make} /></div>
    <nav class="tabs3">{#each TABS as [at, name, says] (at)}<a href={at} aria-label={says} aria-current={at === tab || undefined}><Icon {name} /></a>{/each}</nav>
  </section>
  {#if tab === 'bands'}<Letters {letters} bind:letter pick={(l) => { last = l; }} />{/if}
  {#each shown as p (p.n)}
    {@const on = player.list === p && !!player.song}{@const live = on && player.going}
    <Line class={{ here: on }} href={p.n} round={p.artist} paint={p.artist ? p.songs[0].artist : 'list ' + (p.was || p.n)} icon={icon(p)} name={p.name} small={p.songs.length ? p.says || songs(p.songs.length) : 'nothing yet'}>
      {#if p.songs.length}<Play small {live} of={p.name} onclick={() => playList(p)} />{/if}</Line>
  {/each}
  {#if tab === 'library'}
    <Line href="all" paint="list all" letter="A" name="All songs" small={songs(count)} />
    {#if tofind}<Line href="to-find" paint="list to-find" icon="find" name="Songs to find" small={songs(tofind)} />{/if}
  {/if}
</div>
