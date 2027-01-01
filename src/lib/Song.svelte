<script>
  // Everything about one song.
  import Cover from './Cover.svelte';
  import Moods from './Moods.svelte';
  import Looks from './Looks.svelte';
  import { me } from './wall.svelte.js';
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  import { untrack } from 'svelte';
  import Links from './Links.svelte';
  import { sourcesOf, moreOf } from './links.js';
  import { wakeBands } from './bands.svelte.js';
  import { spot } from './spot.js';
  import Watch from './Watch.svelte';
  import Play from './Play.svelte';
  import Act from './Act.svelte';
  import Top from './Top.svelte';
  import Story from './Story.svelte';
  import { ofSong } from './stories.svelte.js';
  import Row from './Row.svelte';
  import { rabbit, wake, closest } from './rabbit.svelte.js';
  import { playsOf, said } from './plays.svelte.js';
  import { bandLink } from './catalog.js';
  let { song, player, all, homes, play, playSong, similar, nope, remove, split, rate, keep } = $props();
  $effect(() => { wake(); wakeBands(); });
  const here = $derived(player.song === song), going = $derived(here && player.going);
  const like = $derived(rabbit.ready ? untrack(() => closest(song, all.filter((s) => player.playable(s)), 6)) : []);
</script>

<div class="screen" {@attach spot((yes) => { player.seen = yes; })}>
  <Play live={going} of={song.title} onclick={play}>{#snippet children()}<Cover {song} album size={200} />{#if !going}<Round as="i" fill icon="go" />{/if}{/snippet}</Play>
</div>
<Top name={song.title} {keep}>
  {#snippet sub()}by <a href={bandLink(song)}>{song.name}</a>{#if song.album && song.album !== song.title}, from {song.album}{/if}{#if song.year}, {song.year}{/if}{/snippet}
  {#snippet go()}
    <Play live={going} onclick={play} />
    <Round icon="rabbit" lamp="pink" on={player.similar} role="switch" aria-checked={player.similar} title="Follow the White Rabbit" aria-label="Play Similar Songs" class="similar" onclick={similar} />
    <Act what="star" {song} />
    <Act what="add" {song} {rate} />
    <Act what="grade" {song} {rate} />
    <Act what="nope" {song} onclick={nope} />
    <Watch {song} {player} {play} />
    {#if split}<Round icon="cut" title="Split the Video into Its Songs" aria-label="Split the Video into Its Songs" onclick={split} />{/if}
  {/snippet}
</Top>

<main class="body two">
  <div>
    <Story title="Liner Notes" about={ofSong(song)} />
    <Links sources={sourcesOf(song)} more={moreOf(song)} />
    <!-- Only for you to choose, so a guest does not see them here. The buttons above ask to sign up. -->
    {#if me.who !== 'guest'}<h3>Mood</h3>
    <Moods {song} />
    <h3>Colors</h3>
    <Looks {song} songs={all} />{/if}
    {#if said(song)}<h3>Plays</h3><p class="plays">{said(song)}, last on {new Date(playsOf(song).l).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}</p>{/if}
    {#if homes.length}<h3>Playlists</h3><div class="chips">{#each homes as p (p.n)}<a href={p.n}>{p.name}</a>{/each}</div>{/if}
    {#if remove}<Button danger icon="close" class="remove" title="Remove This Song from the Site" onclick={remove}>Not Shoegaze</Button>{/if}
  </div>
  <div>
    {#if like.length}<h3>Similar Songs</h3><div class="rows">{#each like as s (s.id)}<Row slim song={s} {player} play={playSong} {rate} />{/each}</div>{/if}
  </div>
</main>
