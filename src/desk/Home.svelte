<script>
  // The song that plays, everything you can do with it, and below the horizon what else there is to play.
  import { untrack } from 'svelte';
  import Icon from '../lib/Icon.svelte';
  import Top from '../lib/Top.svelte';
  import Shelf from '../phone/Shelf.svelte';
  import Sleeve from './Sleeve.svelte';
  import { cover } from '../lib/covers.js';
  import { dusk } from '../lib/skies.js';
  import { colors } from '../lib/colors.svelte.js';
  import { loved, gradeOf, moodsOf, renegade, toggleStar } from '../lib/marks.svelte.js';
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
  const felt = $derived(me.who !== 'guest' && moodsOf(song).length > 0);
  // A small piece of the sky of a mood. It stands still.
  const sky = (mood, at) => (canvas) => {
    void colors.name;
    const job = (window.requestIdleCallback || setTimeout)(() => dusk(canvas, mood, at, 0, canvas.height, true), { timeout: 400 });
    return () => (window.cancelIdleCallback || clearTimeout)(job);
  };
</script>

<Top name={song.title} href={songLink(song)} {keep}>
  {#snippet before()}<a href={from ? from.n : 'all'}>{from ? from.name : 'All songs'}</a>{/snippet}
  {#snippet sub()}<a href={bandLink(song)}>{song.name}</a>{/snippet}
  {#snippet go()}
    <button class="p only" title={player.going ? 'pause' : 'play'} aria-label={player.going ? 'Pause' : 'Play'} onclick={play}><Icon name={player.going ? 'pause' : 'go'} /></button>
    <button class="only" title="favorite" aria-label="Favorite" aria-pressed={!!loved(song)} onclick={() => toggleStar(song)}><Icon name={loved(song) ? 'starred' : 'star'} /></button>
    <button class="only" title="add to playlist" aria-label="Add to playlist" onclick={() => rate(song, 'add')}><Icon name="addto" /></button>
    <button class="only" title="grade" aria-label="Grade" aria-pressed={!!gradeOf(song)} onclick={() => rate(song, 'grade')}>{#if gradeOf(song)}<b>{gradeOf(song)}</b>{:else}<Icon name="rank" />{/if}</button>
    <button class="only" title="mood" aria-label="Mood" aria-pressed={felt} onclick={() => rate(song, 'mood')}><Icon name="mood" /></button>
    <button class="only" title="play similar songs" aria-label="Play similar" role="switch" aria-checked={player.similar} onclick={() => flip('similar')}><Icon name="rabbit" /></button>
    <button class="only" title={renegade(song) ? 'remove from Renegade Shoegaze' : 'thumbs down'} aria-label={renegade(song) ? 'Remove from Renegade Shoegaze' : 'Thumbs down'} aria-pressed={!!renegade(song)} onclick={nope}><Icon name={renegade(song) ? 'noped' : 'nope'} /></button>
  {/snippet}
  {#snippet side()}<Sleeve name={song.name} paint={song.artist} live={player.going} {play} {next} skip={() => turn(1)} />{/snippet}
</Top>

<main class="body dhome">
  <div class="skies">
    <button class={{ now: any }} onclick={playAny}><canvas width="150" height="80" {@attach sky(undefined, 6)}></canvas><b>any of {count.toLocaleString('en')} songs</b><Icon name={any ? 'pause' : 'go'} /></button>
    {#each moods as p (p.n)}<button class={{ now: live(p) }} onclick={() => playList(p)}><canvas width="120" height="80" {@attach sky(p.mood, 2)}></canvas><b>{p.mood}</b><Icon name={live(p) ? 'pause' : 'go'} /></button>{/each}
    <button class="yolo2" title="a random moment of a random compilation" onclick={yolo}><canvas width="120" height="120" {@attach cover('list 1')}></canvas><b>YOLO</b><Icon name="bolt" /></button>
  </div>
  <Shelf name={fresh ? 'random' : 'recent'} lists={quick} {icon} {player} play={playList} />
  <Shelf name="my playlists" lists={mine} {player} play={playList} />
  <Shelf name="playlists" lists={site} {player} play={playList} />
  <Shelf name="bands i follow" round lists={bands} {player} play={playList} />
  <Shelf name="bands" round lists={some} {player} play={playList} />
  <Shelf name="compilations" lists={[...volumes].reverse()} {player} play={playList} />
  <p class="more"><a href="bands">all {every.length.toLocaleString('en')} bands</a><a href="all">all songs</a>{#if tofind}<a href="to-find">{tofind} songs to find</a>{/if}</p>
</main>
