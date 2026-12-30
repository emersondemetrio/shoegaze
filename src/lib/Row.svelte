<script>
  // One song in a list, the same everywhere: the cover plays, the song's name opens the song, the band's name opens the band.
  // What is left of the row plays too.
  import Icon from './Icon.svelte';
  import Marks from './Marks.svelte';
  import { phone } from './phone.svelte.js';
  import { renegade, forgive, loved, toggleStar } from './marks.svelte.js';
  import { cover } from './covers.js';
  import { bandLink, songLink } from './catalog.js';
  let { song, player, play, rate, own, homes, note } = $props(); // own: on the band's own page, so its name is not needed. homes: the playlists it is in. note: shown in place of the album
  const here = $derived(player.song === song), going = $derived(here && player.going);
</script>

{#if phone.on}
<!-- On a phone the whole row plays. What else there is to do is behind the dots. -->
<div class={['pn', 'prow', 'row', { here }]}>
  <button class="main" aria-label="{going ? 'Pause' : 'Play'} {song.title}, {song.name}" onclick={() => play(song)}><span class="c"><canvas width="60" height="60" {@attach cover(own ? `${song.name} ${song.album || song.title}` : song.artist)}></canvas></span>
    <span class="n"><b>{#if here}<i class={['bars', { still: !going }]}><u></u><u></u><u></u></i>{/if}{song.title}</b><small>{note || (own ? song.album && song.album !== song.title ? song.album : '' : song.name)}</small></span></button>
  <button class={['i', { set: loved(song) }]} aria-label="Favorite: {song.name}, {song.title}" aria-pressed={!!loved(song)} onclick={() => toggleStar(song)}><Icon name={loved(song) ? 'starred' : 'star'} /></button>
  <button class="i dots" aria-label="More for {song.name}, {song.title}" onclick={() => rate(song)}><Icon name="more" /></button>
</div>
{:else}
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={['row', { here, own }]} onclick={(e) => { if (!e.target.closest('a,button')) play(song); }}>
  <button class="cov" aria-label="{going ? 'Pause' : 'Play'} {song.title}, {song.name}" onclick={() => play(song)}><canvas width="60" height="60" {@attach cover(own ? `${song.name} ${song.album || song.title}` : song.artist)}></canvas><Icon name={going ? 'pause' : 'go'} /></button>
  <div class="names"><a class="t" href={songLink(song)}>{song.title}</a>{#if own}{#if song.album}<small>{song.album}</small>{/if}{:else}<a class="b" href={bandLink(song)}>{song.name}</a>{/if}</div>
  {#if !own}<span class={['al', { note }]}>{note || (song.album !== song.title ? song.album : '')}</span>{/if}
  {#if homes}<span class="lists">{#each homes as p (p.n)}<a href="#{p.n}" title={p.name}>{p.name.replace('Shoegaze Compilation ', '')}</a>{/each}</span>{/if}
  <span class="marks">
    {#if renegade(song)}<button class="nope" title="remove from Renegade Shoegaze" aria-label="Remove from Renegade Shoegaze: {song.name}, {song.title}" onclick={() => forgive(song)}><Icon name="noped" /></button>{/if}
    <Marks {song} {rate} />
  </span>
</div>
{/if}
