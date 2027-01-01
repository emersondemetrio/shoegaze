<script>
  // The page of a shoegazer (/@name): their playlists and favorites, the ones they opened. Anybody can listen, no account needed.
  import Top from './Top.svelte';
  import Row from './Row.svelte';
  import Round from './Round.svelte';
  import Avatar from './Avatar.svelte';
  import Shelf from '../phone/Shelf.svelte';
  import { account, save } from './account.svelte.js';
  import { person, meet, hide } from './people.svelte.js';
  import { share } from './share.js';
  import Notes from './Notes.svelte';
  let { name, notes: written, icon, player, playList, playSong, rate } = $props(); // notes: the liner notes. Only the admin writes them
  let failed = $state(false);
  const own = $derived(!!account.name && account.name === name);
  $effect(() => { const n = name; failed = false; (own ? save() : Promise.resolve()).then(() => meet(n)).then((ok) => { if (n === name) failed = !ok; }); });
  const who = $derived(person(name)), lists = $derived((who?.lists || []).filter((l) => l.songs.length)), stars = $derived(who?.stars), notes = $derived(who?.admin ? written : []), songs = $derived(stars?.songs || []);
  const count = (n, what) => `${n.toLocaleString('en')} ${what}${n === 1 ? '' : 's'}`;
  const says = $derived([lists.length && count(lists.length, 'playlist'), songs.length && count(songs.length, 'favorite'), notes.length && count(notes.length, 'liner note')].filter(Boolean).join(', '));
</script>

{#if who}
  <Top {name}>
    {#snippet sub()}{who.hidden ? 'This page is hidden. Nobody else sees it.' : says || 'Nothing here yet.'}{/snippet}
    {#snippet go()}
      <Round icon="share" title="Share" aria-label="Share This Page" onclick={() => share('@' + name, '@' + name, (...x) => player.say(...x))} />
      {#if own}<Round icon="edit" title="Edit" aria-label="Edit Your Page" href="account" />
      {:else if account.admin && !who.admin}<Round icon={who.hidden ? 'lock' : 'unlock'} lamp="red" on={who.hidden} title={who.hidden ? 'Show This Page Again' : 'Hide This Page'} aria-label={who.hidden ? 'Show This Page Again' : 'Hide This Page'} onclick={() => hide(name, !who.hidden)} />{/if}
    {/snippet}
    {#snippet side()}<span class="me1"><Avatar {name} /></span>{/snippet}
  </Top>
  <main class="body account">
    <Notes {notes} />
    <Shelf name="Playlists" {lists} {icon} {player} play={playList} />
    {#if songs.length}<h3>Favorites <a href={stars.n}>All of Them</a></h3>
      <div class="rows">{#each songs.slice(0, 12) as s (s.id)}<Row song={s} {player} play={(x) => playSong(x, songs, stars)} {rate} />{/each}</div>{/if}
  </main>
{:else}
  <Top name={who === null ? 'Nobody Here' : '@' + name}>{#snippet sub()}{who === null ? `There is no shoegazer named ${name}.` : failed ? 'No connection. Try again.' : ''}{/snippet}</Top>
{/if}
