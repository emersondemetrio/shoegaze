<script>
  // The top of a band's page: who they are, play, follow, and every place where they live online.
  import Round from './Round.svelte';
  import Top from './Top.svelte';
  import Play from './Play.svelte';
  import Sleeve from '../desk/Sleeve.svelte';
  import { moodOf } from './marks.svelte.js';
  import { icons } from './icons.js';
  import { siteName } from './words.js';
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
    <Play live={playing} onclick={play} />
    <Round icon="any" lamp="warm" on={!!(on && player.shuffle === 'list')} title="Random" aria-label="Random" aria-pressed={on && player.shuffle === 'list'} onclick={random} />
    <Round icon="rabbit" lamp="pink" on={!!similar} role="switch" aria-checked={similar} title="Play Similar Songs" aria-label="Play Similar Songs" onclick={rabbit} />
    <Round icon={follows(key) ? 'starred' : 'star'} lamp="warm" on={!!follows(key)} title={follows(key) ? 'Following' : 'Follow'} aria-label="Follow" aria-pressed={!!follows(key)} onclick={() => toggleFollow(key)} />
    {#each homes as [name, url, look] (url)}<Round class={{ look }} icon={icons[name] ? name : 'site'} target="_blank" rel="noopener" href={url} title={look ? `Search ${siteName(name)}` : siteName(name)} aria-label={look ? `Search ${siteName(name)}` : siteName(name)} />{/each}
    {#if me.who === 'admin'}<Round icon="plus" onclick={addLink} title="Add Link" aria-label="Add a link to {band.name}" />{/if}
  {/snippet}
  {#snippet side()}<Sleeve small mood={band.songs.includes(player.song) ? moodOf(player.song, player.list) : undefined} name={band.name} paint={band.songs[0].artist} band={band.songs[0]} live={playing} {play} />{/snippet}
</Top>
