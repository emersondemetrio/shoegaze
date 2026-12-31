<script>
  // One song in a list, the same everywhere: the cover plays, the song's name opens the song, the band's name opens the band.
  // What is left of the row plays too.
  import Icon from './Icon.svelte';
  import { phone } from './phone.svelte.js';
  import { renegade, loved, gradeOf, toggleStar } from './marks.svelte.js';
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
  <button class="main" aria-label="{going ? 'Pause' : 'Play'} {song.title}, {song.name}" onclick={() => play(song)}><span class="c"><canvas width="60" height="60" {@attach cover(own ? `${song.name} ${song.album || song.title}` : song.artist)}></canvas></span>
    <span class="n"><b>{#if here}<i class={['bars', { still: !going }]}><u></u><u></u><u></u></i>{/if}{song.title}</b><small>{note || (own ? song.album && song.album !== song.title ? song.album : '' : song.name)}</small></span></button>
  <button class={['i', { set: loved(song) }]} aria-label="Favorite: {song.name}, {song.title}" aria-pressed={!!loved(song)} onclick={() => toggleStar(song)}><Icon name={loved(song) ? 'starred' : 'star'} /></button>
  <button class="i dots" aria-label="More for {song.name}, {song.title}" onclick={() => rate(song)}><Icon name="more" /></button>
</div>
{:else}
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={['row', 'dr', { here, own, slim }]} onclick={(e) => { if (!e.target.closest('a,button')) play(song); }}>
  <button class="cov" aria-label="{going ? 'Pause' : 'Play'} {song.title}, {song.name}" onclick={() => play(song)}><canvas width="60" height="60" {@attach cover(own ? `${song.name} ${song.album || song.title}` : song.artist)}></canvas><Icon name={going ? 'pause' : 'go'} /></button>
  <a class="t" href={songLink(song)}>{song.title}</a>
  {#if own}<span class="al">{song.album !== song.title ? song.album : ''}</span><span class="lists">{#each homes || [] as p (p.n)}<a href="#{p.n}" title={p.name}>{p.name.replace('Shoegaze Compilation ', '')}</a>{/each}</span>
  {:else}<a class="b" href={bandLink(song)}>{song.name}</a>{#if !slim}<span class={['al', { note }]}>{note || (song.album !== song.title ? song.album : '')}</span>{/if}{/if}
  <span class="marks">
    <button class={['i', 'star', { set: loved(song) }]} title="favorite" aria-label="Favorite: {what}" aria-pressed={!!loved(song)} onclick={() => toggleStar(song)}><Icon name={loved(song) ? 'starred' : 'star'} /></button>
    <button class={['i', 'grade', { set: gradeOf(song) }]} title="grade" aria-label="{gradeOf(song) ? `Grade ${gradeOf(song)} of 10` : 'Grade'}: {what}" onclick={() => rate(song, 'grade')}>{#if gradeOf(song)}{gradeOf(song)}{:else}<Icon name="rank" />{/if}</button>
    {#if !slim}
      <button class="i" title="add to playlist" aria-label="Add to playlist: {what}" onclick={() => rate(song, 'add')}><Icon name="addto" /></button>
      <button class="i wide" title="mood" aria-label="Mood: {what}" onclick={() => rate(song, 'mood')}><Icon name="mood" /></button>
      <button class={['i', 'nope', { wide: !renegade(song), set: renegade(song) }]} title={renegade(song) ? 'remove from Renegade Shoegaze' : 'thumbs down'} aria-label="{renegade(song) ? 'Remove from Renegade Shoegaze' : 'Thumbs down'}: {what}" onclick={() => rate(song, 'nope')}><Icon name={renegade(song) ? 'noped' : 'nope'} /></button>
      <button class="i wide" title="play similar songs" aria-label="Play similar: {what}" onclick={() => rate(song, 'similar')}><Icon name="rabbit" /></button>
    {/if}
    <button class="i" title="more" aria-label="More for {what}" onclick={() => rate(song)}><Icon name="more" /></button>
  </span>
  {#if !slim}<span class="long">{long}</span>{/if}
</div>
{/if}
