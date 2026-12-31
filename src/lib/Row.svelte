<script>
  // One song in a list, the same everywhere: the cover plays, the song's name opens the song, the band's name opens the band.
  // What is left of the row plays too.
  import Icon from './Icon.svelte';
  import Play from './Play.svelte';
  import Act from './Act.svelte';
  import { phone } from './phone.svelte.js';
  import { renegade } from './marks.svelte.js';
  import { cover } from './covers.js';
  import { bandLink, songLink } from './catalog.js';
  let { song, player, play, rate, own, homes, note, slim } = $props(); // own: on the band's own page, so its name is not needed. homes: the playlists it is in. note: shown in place of the album. slim: for a narrow place
  const here = $derived(player.song === song), going = $derived(here && player.going);
  const what = $derived(`${song.name}, ${song.title}`);
  const long = $derived.by(() => { const x = song.videos.find((y) => y.e), n = x ? Math.round(x.e - x.t) : 0; return n > 0 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : ''; });
</script>

{#if phone.on}
<!-- On a phone the whole row plays. What else there is to do is behind the dots. -->
<div class={['pn', 'prow', 'row', { here }]}>
  <Play class="main" live={going} of="{song.title}, {song.name}" onclick={() => play(song)}>{#snippet children()}<span class="c"><canvas width="60" height="60" {@attach cover(own ? `${song.name} ${song.album || song.title}` : song.artist)}></canvas></span>
    <span class="n"><b>{#if here}<i class={['bars', { still: !going }]}><u></u><u></u><u></u></i>{/if}{song.title}</b><small>{note || (own ? song.album && song.album !== song.title ? song.album : '' : song.name)}</small></span>{/snippet}</Play>
  <Act what="star" {song} of={what} />
  <Act what="song" class="i dots" {song} {rate} of={what} />
</div>
{:else}
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={['row', 'dr', { here, own, slim }]} onclick={(e) => { if (!e.target.closest('a,button')) play(song); }}>
  <Play class="cov" live={going} of="{song.title}, {song.name}" onclick={() => play(song)}>{#snippet children(icon)}<canvas width="60" height="60" {@attach cover(own ? `${song.name} ${song.album || song.title}` : song.artist)}></canvas><Icon name={icon} />{/snippet}</Play>
  <a class="t" href={songLink(song)}>{song.title}</a>
  {#if own}<span class="al">{song.album !== song.title ? song.album : ''}</span><span class="lists">{#each homes || [] as p (p.n)}<a href={p.n} title={p.name}>{p.name.replace('Shoegaze Compilation ', '')}</a>{/each}</span>
  {:else}<a class="b" href={bandLink(song)}>{song.name}</a>{#if !slim}<span class={['al', { note }]}>{note || (song.album !== song.title ? song.album : '')}</span>{/if}{/if}
  <span class="marks">
    <Act what="star" {song} of={what} />
    <Act what="grade" {song} {rate} of={what} />
    {#if !slim}
      <Act what="add" {song} {rate} of={what} />
      <Act what="mood" class="i wide" {song} {rate} of={what} />
      <Act what="nope" class={['i', { wide: !renegade(song) }]} {song} {rate} of={what} />
      <Act what="similar" class="i wide" {song} {rate} of={what} on={here && player.similar} />
    {/if}
    <Act what="song" {song} {rate} of={what} />
  </span>
  {#if !slim}<span class="long">{long}</span>{/if}
</div>
{/if}
