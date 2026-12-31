<script>
  // Everything about one song.
  import { untrack } from 'svelte';
  import Icon from './Icon.svelte';
  import Play from './Play.svelte';
  import Act from './Act.svelte';
  import Top from './Top.svelte';
  import Row from './Row.svelte';
  import { MOODS, moodsOf, toggleMood, gradeOf, setGrade } from './marks.svelte.js';
  import { rabbit, wake, closest } from './rabbit.svelte.js';
  import { playsOf, said } from './plays.svelte.js';
  import { cover } from './covers.js';
  import { bandLink } from './catalog.js';
  let { song, player, all, homes, sites, google, play, playSong, similar, nope, remove, split, rate, keep, seen = $bindable() } = $props();
  $effect(() => { wake(); });
  const here = $derived(player.song === song), going = $derived(here && player.going);
  const like = $derived(rabbit.ready ? untrack(() => closest(song, all.filter((s) => player.playable(s)), 6)) : []);
  const eye = (node) => { const o = new IntersectionObserver((e) => { seen = e.at(-1).intersectionRatio > 0.4; }, { threshold: [0, 0.4, 0.8] }); o.observe(node); return () => { o.disconnect(); seen = false; }; };
</script>

<div class="screen" {@attach eye}>
  <!-- The video lies on top of this when the song plays. -->
  <Play live={going} of={song.title} onclick={play}>{#snippet children()}<canvas width="200" height="200" {@attach cover(`${song.name} ${song.album || song.title}`)}></canvas><i><Icon name="go" /></i>{/snippet}</Play>
</div>
<Top name={song.title} {keep}>
  {#snippet sub()}by <a href={bandLink(song)}>{song.name}</a>{#if song.album && song.album !== song.title}, from {song.album}{/if}{#if song.year}, {song.year}{/if}{/snippet}
  {#snippet go()}
    <Play class="p only" live={going} onclick={play} />
    <button role="switch" aria-checked={player.similar && here} title="play similar songs" aria-label="Similar" class="similar" onclick={similar}><Icon name="rabbit" /><span class="word">similar</span></button>
    <Act what="star" class="only" {song} />
    <Act what="add" class="only" {song} {rate} />
    <Act what="grade" class="only" {song} {rate} />
    <Act what="nope" class="only" {song} onclick={nope} />
    {#if split}<button title="split the video into its songs" onclick={split}><Icon name="cut" />split</button>{/if}
  {/snippet}
</Top>

<main class="body two">
  <div>
    <h3>grade</h3>
    <div class="chips grades">{#each { length: 10 }, i}<button aria-pressed={gradeOf(song) === i + 1} onclick={() => setGrade(song, gradeOf(song) === i + 1 ? 0 : i + 1)}>{i + 1}</button>{/each}</div>
    <h3>mood</h3>
    <div class="chips moods">{#each MOODS as m (m)}<button class={m} aria-pressed={moodsOf(song).includes(m)} onclick={() => toggleMood(song, m)}>{m}</button>{/each}</div>
    {#if said(song)}<h3>plays</h3><p class="plays">{said(song)}, last on {new Date(playsOf(song).l).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}</p>{/if}
    {#if homes.length}<h3>playlists</h3><div class="chips">{#each homes as p (p.n)}<a href={p.n}>{p.name}</a>{/each}</div>{/if}
    <h3>links</h3>
    <div class="chips">{#each sites as [name, url] (name)}<a target="_blank" rel="noopener" href={url}><Icon {name} />{name}</a>{/each}<a target="_blank" rel="noopener" href={google}><Icon name="find" />google</a></div>
    {#if remove}<button class="remove" title="remove this song from the site" onclick={remove}><Icon name="close" />not shoegaze</button>{/if}
  </div>
  <div>
    {#if like.length}<h3>similar songs</h3><div class="rows">{#each like as s (s.id)}<Row slim song={s} {player} play={playSong} {rate} />{/each}</div>{/if}
  </div>
</main>
