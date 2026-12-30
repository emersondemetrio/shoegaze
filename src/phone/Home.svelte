<script>
  // Everything plays with one tap: any song, a mood, a moment, or what you had on last.
  import Icon from '../lib/Icon.svelte';
  import Colors from '../lib/Colors.svelte';
  import Shelf from './Shelf.svelte';
  import { cover } from '../lib/covers.js';
  import { skyline } from './skyline.js';
  import { account } from '../lib/account.svelte.js';
  import { me } from '../lib/wall.svelte.js';
  import { follows, wakeBands } from '../lib/bands.svelte.js';
  let { player, count, quick, icon, moods, mine, site, volumes, artists, every, playAny, playList, yolo, who, keep } = $props();
  $effect(() => { wakeBands(); });
  const any = $derived(player.going && player.shuffle === 'all');
  const bands = $derived(me.who === 'guest' ? [] : [...artists.values()].filter((a) => follows(a.songs[0].by)).sort((a, b) => follows(b.songs[0].by).localeCompare(follows(a.songs[0].by))));
  const most = $derived([...every].sort((a, b) => b.songs.length - a.songs.length).slice(0, 14));
  const live = (p) => player.going && player.list === p && player.shuffle !== 'all';
  const name = (p) => (Number(p.n) ? `Compilation #${p.n}` : p.name);
</script>

<div class="pn home">
  <section class="hero" {@attach skyline}>
    <div class="head">
      <button class="who" aria-label={account.token ? 'Your account' : 'Sign in'} onclick={who}>{#if account.token}{account.email[0]?.toUpperCase()}{:else}<Icon name="person" />{/if}</button>
      <h1><a href="#">shoegaze</a></h1>
      <Colors say={(what) => player.say(what)} />
    </div>
    <button class="any" onclick={playAny}><span><b>Play</b>any of {count.toLocaleString('en')} songs</span><i class="go"><Icon name={any ? 'pause' : 'go'} /></i></button>
  </section>
  <div class="feels">
    {#each moods as p (p.n)}<button class={{ now: live(p) }} onclick={() => playList(p)}><i class={p.mood}><Icon name={live(p) ? 'pause' : 'go'} /></i>{p.mood}</button>{/each}
    <button onclick={yolo}><i class="yo"><Icon name="bolt" /></i>YOLO</button>
  </div>
  <div class="quick">
    {#each quick as p (p.n)}<button class={{ now: player.list === p && !!player.song }} aria-label="{live(p) ? 'Pause' : 'Play'} {name(p)}" onclick={() => playList(p)}><span class="c"><canvas width="60" height="60" {@attach cover('list ' + (p.was || p.n))}></canvas>{#if live(p)}<Icon name="pause" />{:else if icon(p)}<Icon name={icon(p)} />{/if}</span><b>{name(p)}</b></button>{/each}
  </div>
  {#if keep.count}<p class="late"><button onclick={keep.again}>{keep.count} {keep.count === 1 ? 'change' : 'changes'} not saved. try again</button></p>{/if}
  <Shelf name="My playlists" lists={mine} {player} play={playList} />
  <Shelf name="Playlists" lists={site} {player} play={playList} />
  <Shelf name="Bands I follow" round lists={bands} {player} play={playList} />
  <Shelf name="Bands" round lists={most} {player} play={playList} />
  <Shelf name="Compilations" lists={[...volumes].reverse()} {player} play={playList} />
</div>
