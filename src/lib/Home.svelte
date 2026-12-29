<script>
  // Where you left off, your playlists, the bands you follow, and every compilation. A cover plays, a name opens.
  import Icon from './Icon.svelte';
  import Top from './Top.svelte';
  import Tile from './Tile.svelte';
  import { follows, wakeBands } from './bands.svelte.js';
  import { bandLink, songLink } from './catalog.js';
  let { song, player, own, moods, mine, volumes, tofind, artists, every, play, playList, playMood, yolo, flip, keep } = $props(); // song: the one that plays, or that waits from last time
  $effect(() => { wakeBands(); });
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const bands = $derived([...artists.values()].filter((a) => follows(a.songs[0].by)).sort((a, b) => follows(b.songs[0].by).localeCompare(follows(a.songs[0].by))));
  const most = $derived([...every].sort((a, b) => b.songs.length - a.songs.length).slice(0, 12)); // the ones with the most songs here
</script>

<Top name={song ? song.title : 'start somewhere'} {keep}>
  {#snippet sub()}
    {#if song}{player.going ? 'playing' : 'go on with it'}. by <a href={bandLink(song)}>{song.name}</a>{#if player.length}, {clock(player.time)} of {clock(player.length)}{/if}{#if player.list}, in <a href="#{player.list.n}">{player.list.name}</a>{/if}
    {:else}every shoegaze song i ever loved, all of them slightly out of focus{/if}
  {/snippet}
  {#snippet go()}
    <button class="p" onclick={play}><Icon name={player.going ? 'pause' : 'go'} />{player.going ? 'pause' : 'play'}</button>
    {#if song}<a class="btn" href={songLink(song)}>the song</a>{/if}
    <button role="switch" aria-checked={player.shuffle} title="the next song comes from any playlist" onclick={() => flip('shuffle')}><Icon name="any" />random</button>
    <button title="a random moment of a random compilation" onclick={yolo}>YOLO</button>
    {#each moods as p (p.n)}<button class={['mood', p.mood]} title="play something {p.mood}" onclick={() => playMood(p)}>{p.mood}</button>{/each}
  {/snippet}
</Top>


<main class="body">
  <h3>yours</h3>
  <div class="tiles">{#each own as p, i (p.n)}<Tile list={p} icon={['starred', 'rank', 'noped'][i]} {player} play={playList} />{/each}{#each mine.filter((p) => !p.mix) as p (p.n)}<Tile list={p} {player} play={playList} />{/each}</div>
  {#if bands.length}<h3>bands i follow</h3><div class="tiles round">{#each bands as a (a.n)}<Tile list={a} {player} play={playList} />{/each}</div>{/if}
  <h3>moods</h3>
  <div class="tiles">{#each moods as p (p.n)}<Tile list={p} icon="mood" {player} play={playList} />{/each}</div>
  <h3>bands</h3>
  <div class="tiles round">{#each most as a (a.n)}<Tile list={a} {player} play={playList} />{/each}</div>
  <p class="more"><a href="#bands">all {every.length.toLocaleString('en')} bands, A to Z</a></p>
  <h3>compilations</h3>
  <div class="tiles">{#each [...volumes].reverse() as p (p.n)}<Tile list={p} {player} play={playList} />{/each}</div>
  <h3>mixes i saved</h3>
  <div class="tiles">{#each mine.filter((p) => p.mix) as p (p.n)}<Tile list={p} {player} play={playList} />{/each}</div>
  <p class="more"><a href="#all">every song, A to Z</a>{#if tofind.songs.length}<a href="#to-find">{tofind.songs.length} songs to find</a>{/if}</p>
</main>
