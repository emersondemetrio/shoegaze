<script>
  // Everything plays with one tap: any song, a mood, a moment, or what you had on last.
  import Round from '../lib/Round.svelte';
  import { untrack } from 'svelte';
  import Icon from '../lib/Icon.svelte';
  import Mood from '../lib/Mood.svelte';
  import Play from '../lib/Play.svelte';
  import Colors from '../lib/Colors.svelte';
  import Avatar from '../lib/Avatar.svelte';
  import Shelf from './Shelf.svelte';
  import { cover } from '../lib/covers.js';
  import { skyline, longest } from './skyline.js';
  import { bandLink, songLink } from '../lib/catalog.js';
  import { account } from '../lib/account.svelte.js';
  import { me } from '../lib/wall.svelte.js';
  import { follows, wakeBands } from '../lib/bands.svelte.js';
  let { player, song, from, play, count, quick, icon, moods, mine, site, volumes, artists, every, playAny, playList, yolo, who, keep } = $props();
  $effect(() => { wakeBands(); });
  const any = $derived(player.going && player.shuffle === 'all');
  const bands = $derived(me.who === 'guest' ? [] : [...artists.values()].filter((a) => follows(a.songs[0].by)).sort((a, b) => follows(b.songs[0].by).localeCompare(follows(a.songs[0].by))));
  // Bands with more than one song, other ones each time.
  const some = untrack(() => every.filter((a) => a.songs.length > 1).map((a) => [Math.random(), a]).sort((a, b) => a[0] - b[0]).slice(0, 14).map((x) => x[1]));
  const live = (p) => player.going && player.list === p && player.shuffle !== 'all';
  const name = (p) => (Number(p.n) ? `Compilation #${p.n}` : p.name);
</script>

<div class="pn home">
  <section class="hero" {@attach skyline}>
    <div class="head">
      <Round class="who" aria-label={account.token ? 'Your account' : 'Sign in'} onclick={who}><Avatar /></Round>
      <h1><a href="./">shoegaze</a></h1>
      <Round class="about1" icon="info" href="about" aria-label="About" />
      <Colors say={(what) => player.say(what)} />
    </div>
    {#if player.song}<div class="any song1"><div><a class="from" href={from ? from.n : 'all'}>{from ? from.name : 'All songs'}</a>
      <a class="t" href={songLink(song)} style:--word={longest(song.title)}><b class={{ long: song.title.length > 14, longer: song.title.length > 26 }}>{song.title}</b></a><a class="b" href={bandLink(song)}>{song.name}</a></div>
      <Play class={['go', { waiting: player.status === 'loading' }]} live={player.going} of={song.title} onclick={play} /></div>
    {:else}<Play class="any" live={any} of="any song" onclick={playAny}>{#snippet children(icon)}<span><b>Play</b>any of {count.toLocaleString('en')} songs</span><i class="go"><Icon name={icon} /></i>{/snippet}</Play>{/if}
  </section>
  <div class="moods1">
    {#if player.song}<Mood of="any" live={any} onclick={playAny} />{/if}
    {#each moods as p (p.n)}<Mood of={p.mood} live={live(p)} onclick={() => playList(p)} />{/each}
    <Mood of="yolo" aria-label="YOLO: a random moment of a random compilation" title="a random moment of a random compilation" onclick={yolo} />
  </div>
  <div class="quick">
    {#each quick as p (p.n)}<Play class={{ now: player.list === p && !!player.song }} live={live(p)} of={name(p)} onclick={() => playList(p)}>{#snippet children()}<span class="c"><canvas width="60" height="60" {@attach cover('list ' + (p.was || p.n))}></canvas>{#if live(p)}<Icon name="pause" />{:else if icon(p)}<Icon name={icon(p)} />{/if}</span><b>{name(p)}</b>{/snippet}</Play>{/each}
  </div>
  {#if keep.count}<p class="late"><button onclick={keep.again}>{keep.count} {keep.count === 1 ? 'change' : 'changes'} not saved. try again</button></p>{/if}
  <Shelf name="My playlists" lists={mine} {player} play={playList} />
  <Shelf name="Playlists" lists={site} {player} play={playList} />
  <Shelf name="Bands I follow" round lists={bands} {player} play={playList} />
  <Shelf name="Bands" round lists={some} {player} play={playList} />
  <Shelf name="Compilations" lists={[...volumes].reverse()} {player} play={playList} />
</div>
