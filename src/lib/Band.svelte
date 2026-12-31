<script>
  // The top of a band's page: who they are, play, follow, and every place where they live online.
  import Top from './Top.svelte';
  import Icon from './Icon.svelte';
  import Sleeve from '../desk/Sleeve.svelte';
  import { icons } from './icons.js';
  import { follows, toggleFollow, aboutBand, homesOfBand } from './bands.svelte.js';
  import { me } from './wall.svelte.js';
  let { on, random, player, band, playing, similar, play, rabbit, keep, addLink } = $props(); // band is the list of its songs
  const key = $derived(band.songs[0].by);
  const line = $derived([aboutBand(key), `${band.songs.length} ${band.songs.length === 1 ? 'song' : 'songs'}`].filter(Boolean).join('. '));
  const homes = $derived(homesOfBand(band));
</script>

<Top name={band.name} {keep}>
  {#snippet sub()}{line}{/snippet}
  {#snippet go()}
    <button class="p only" title={playing ? 'pause' : 'play'} aria-label={playing ? 'Pause' : 'Play'} onclick={play}><Icon name={playing ? 'pause' : 'go'} /></button>
    <button aria-pressed={on && player.shuffle === 'list'} onclick={random}><Icon name="any" />random</button>
    <button role="switch" aria-checked={similar} title="play similar songs" onclick={rabbit}><Icon name="rabbit" />similar</button>
    <button aria-pressed={!!follows(key)} onclick={() => toggleFollow(key)}><Icon name={follows(key) ? 'starred' : 'star'} />{follows(key) ? 'following' : 'follow'}</button>
    {#each homes as [name, url, look] (url)}<a class={['btn', 'only', { look }]} target="_blank" rel="noopener" href={url} title={look ? `search ${name}` : name} aria-label={look ? `Search ${name}` : name}><Icon name={icons[name] ? name : 'site'} /></a>{/each}
    {#if me.who === 'admin'}<button class="only" onclick={addLink} title="add link" aria-label="Add a link to {band.name}"><Icon name="plus" /></button>{/if}
  {/snippet}
  {#snippet side()}<Sleeve small name={band.name} paint={band.songs[0].artist} live={playing} {play} />{/snippet}
</Top>
