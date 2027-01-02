<script>
  // Everything plays with one tap: any song, a mood, a moment, or what you had on last.
  import Cover from '../lib/Cover.svelte';
  import Button from '../lib/Button.svelte';
  import Round from '../lib/Round.svelte';
  import { untrack } from 'svelte';
  import Mood from '../lib/Mood.svelte';
  import Icon from '../lib/Icon.svelte';
  import { listName } from '../lib/words.js';
  import Play from '../lib/Play.svelte';
  import Shelf from './Shelf.svelte';
  import { skyline, longest } from './skyline.js';
  import { bandLink, songLink } from '../lib/catalog.js';
  import { me } from '../lib/wall.svelte.js';
  import { follows, wakeBands } from '../lib/bands.svelte.js';
  let { player, song, from, play, count, quick, icon, moods, mine, site, volumes, artists, every, playAny, another, anyOn, playList, yolo, keep } = $props();
  $effect(() => { wakeBands(); });
  const any = $derived(player.going && player.shuffle === 'all');
  const bands = $derived(me.who === 'guest' ? [] : [...artists.values()].filter((a) => follows(a.songs[0].by)).sort((a, b) => follows(b.songs[0].by).localeCompare(follows(a.songs[0].by))));
  // Bands with more than one song, other ones each time.
  const some = untrack(() => every.filter((a) => a.songs.length > 1).map((a) => [Math.random(), a]).sort((a, b) => a[0] - b[0]).slice(0, 14).map((x) => x[1]));
</script>

<div class="pn home">
  <section class="hero" {@attach skyline}>
    {#if player.song}<div class="any song1"><div><a class="from" href={from ? from.n : 'all'}>{from ? from.name : 'All Songs'}</a>
      <a class="t" href={songLink(song)} style:--word={longest(song.title)}><b class={{ long: song.title.length > 14, longer: song.title.length > 26 }}>{song.title}</b></a><a class="b" href={bandLink(song)}>{song.name}</a></div>
      <Play waiting={player.status === 'loading'} live={player.going} of={song.title} onclick={play} /></div>
    {:else}<Play class="any" live={any} of="All Songs" onclick={playAny}>{#snippet children(icon)}<span><b>Play</b>Any of {count.toLocaleString('en')} songs</span><Round as="i" fill {icon} />{/snippet}</Play>{/if}
  </section>
  <div class="moods1">
    <Mood of="any" href="all" live={any} on={anyOn} {another} onclick={playAny} />
    {#each moods as p (p.n)}<Mood of={p.mood} href={p.n} live={player.plays(p)} onclick={() => playList(p)} />{/each}
    <Mood of="yolo" aria-label="YOLO: a random moment of a random compilation" title="A Random Moment of a Random Compilation" onclick={yolo} />
  </div>
  <div class="quick">
    {#each quick as p (p.n)}<div class={{ now: player.isOn(p) }}><Play class="c" live={player.plays(p)} of={listName(p)} onclick={() => playList(p)}>{#snippet children(go)}<Cover of={'list ' + (p.was || p.n)} /><Icon name={go} />{/snippet}</Play><a href={p.n}><b>{listName(p)}</b></a></div>{/each}
  </div>
  {#if keep.count}<p class="late"><Button onclick={keep.again}>{keep.count} {keep.count === 1 ? 'change' : 'changes'} not saved. Try again.</Button></p>{/if}
  <Shelf name="My Playlists" lists={mine} {player} play={playList} />
  <Shelf name="Playlists" lists={site} {player} play={playList} />
  <Shelf name="Bands I Follow" round lists={bands} {player} play={playList} />
  <Shelf name="Bands" round lists={some} {player} play={playList} />
  <Shelf name="Compilations" lists={[...volumes].reverse()} {player} play={playList} />
  <p class="book1"><a class="door" href="book"><i></i>The Yellow Book</a></p>
</div>
