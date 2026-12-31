<script>
  // The song that plays, everything you can do with it, and below the horizon what else there is to play.
  import { untrack } from 'svelte';
  import Icon from '../lib/Icon.svelte';
  import Play from '../lib/Play.svelte';
  import Vinyl from '../lib/Vinyl.svelte';
  import Act from '../lib/Act.svelte';
  import Top from '../lib/Top.svelte';
  import Shelf from '../phone/Shelf.svelte';
  import Sleeve from './Sleeve.svelte';
  import { moodOf } from '../lib/marks.svelte.js';
  import { follows, wakeBands } from '../lib/bands.svelte.js';
  import { bandLink, songLink } from '../lib/catalog.js';
  import { me } from '../lib/wall.svelte.js';
  let { song, from, next, player, count, quick, fresh, icon, moods, mine, site, volumes, artists, every, tofind, play, turn, flip, nope, rate, playAny, playList, yolo, keep } = $props(); // song: the one that plays, or that waits
  $effect(() => { wakeBands(); });
  const any = $derived(player.going && player.shuffle === 'all');
  const live = (p) => player.going && player.list === p && player.shuffle !== 'all';
  const bands = $derived(me.who === 'guest' ? [] : [...artists.values()].filter((a) => follows(a.songs[0].by)).sort((a, b) => follows(b.songs[0].by).localeCompare(follows(a.songs[0].by))));
  // Bands with more than one song, other ones each time.
  const some = untrack(() => every.filter((a) => a.songs.length > 1).map((a) => [Math.random(), a]).sort((a, b) => a[0] - b[0]).slice(0, 20).map((x) => x[1]));
</script>

<Top name={song.title} href={songLink(song)} {keep}>
  {#snippet before()}<a href={from ? from.n : 'all'}>{from ? from.name : 'All songs'}</a>{/snippet}
  {#snippet sub()}<a href={bandLink(song)}>{song.name}</a>{/snippet}
  {#snippet go()}
    <Play class="p only" live={player.going} onclick={play} />
    <Act what="star" class="only" {song} />
    <Act what="add" class="only" {song} {rate} />
    <Act what="grade" class="only" {song} {rate} />
    <Act what="mood" class="only" {song} {rate} />
    <Act what="similar" class="only" on={player.similar} onclick={() => flip('similar')} />
    <Act what="nope" class="only" {song} onclick={nope} />
  {/snippet}
  {#snippet side()}<Sleeve mood={moodOf(song, from)} name={song.name} paint={song.artist} live={player.going} {play} {next} skip={() => turn(1)} />{/snippet}
</Top>

<main class="body dhome">
  <div class="vins">
    <Vinyl of="any" live={any} title="any of {count.toLocaleString('en')} songs" onclick={playAny} />
    {#each moods as p (p.n)}<Vinyl of={p.mood} live={live(p)} onclick={() => playList(p)} />{/each}
    <Vinyl of="yolo" aria-label="YOLO: a random moment of a random compilation" title="a random moment of a random compilation" onclick={yolo} />
  </div>
  <Shelf name={fresh ? 'random' : 'recent'} lists={quick} {icon} {player} play={playList} />
  <Shelf name="my playlists" lists={mine} {player} play={playList} />
  <Shelf name="playlists" lists={site} {player} play={playList} />
  <Shelf name="bands i follow" round lists={bands} {player} play={playList} />
  <Shelf name="bands" round lists={some} {player} play={playList} />
  <Shelf name="compilations" lists={[...volumes].reverse()} {player} play={playList} />
  <p class="more"><a href="bands">all {every.length.toLocaleString('en')} bands</a><a href="all">all songs</a>{#if tofind}<a href="to-find">{tofind} songs to find</a>{/if}</p>
</main>
