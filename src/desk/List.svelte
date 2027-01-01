<script module>
  let last = 'A'; // the way back leads to the letter you were on
</script>
<script>
  // A playlist: its name, play, and every song in it.
  import Letters from '../lib/Letters.svelte';
  import Round from '../lib/Round.svelte';
  import Play from '../lib/Play.svelte';
  import Top from '../lib/Top.svelte';
  import Row from '../lib/Row.svelte';
  import { moodOf } from '../lib/marks.svelte.js';
  import ListActs from '../lib/ListActs.svelte';
  import Sleeve from './Sleeve.svelte';
  let { list, songs, player, play, playSong, random, rate, keep, empty, aim, edit, add } = $props(); // list is null for all songs
  const name = $derived(list ? list.name : 'All Songs'), own = $derived(!!list?.here);
  const on = $derived(player.isOn(list)), live = $derived(player.plays(list));
  // Thousands of songs come one letter at a time.
  const letters = $derived(list ? [] : [...new Set(songs.map((s) => s.letter))]);
  let letter = $state(last);
  $effect.pre(() => { if (!list && aim) letter = last = aim.letter; }); // the letter of the song that plays
  const shown = $derived(list ? songs : songs.filter((s) => s.letter === letter));
</script>

<Top {name} {keep}>
  {#snippet before()}{#if list?.by}<a href="@{list.by}">@{list.by}</a>{/if}{/snippet}
  {#snippet sub()}{songs.length ? `${songs.length.toLocaleString('en')} ${songs.length === 1 ? 'song' : 'songs'}` : empty}{/snippet}
  {#snippet go()}
    {#if songs.length}<Play {live} onclick={play} />
      {#if !list?.like}<Round icon="any" lamp="warm" on={!!(on && player.shuffle === 'list')} title="Random" aria-label="Random" aria-pressed={on && player.shuffle === 'list'} onclick={random} />{/if}{/if}
    {#if own}<Round icon="edit" title="Edit" aria-label="Edit" onclick={edit} /><Round icon="plus" title="Add Songs" aria-label="Add Songs" onclick={add} />{/if}
    {#if list && !list.like}<ListActs {list} {player} />{/if}
  {/snippet}
  {#snippet side()}{#if songs.length}<Sleeve small mood={on ? moodOf(player.song, list) : list?.mood} {name} paint={'list ' + (list ? list.was || list.n : 'all')} {live} {play} />{/if}{/snippet}
</Top>
<main class="body">
  {#if letters.length}<Letters {letters} bind:letter pick={(l) => { last = l; }} />{/if}
  <div class="rows">{#each shown as s, i (s.id)}<Row song={s} {player} play={playSong} {rate} note={list?.note?.(s)} place={list?.ranked && i + 1} />{/each}</div>
</main>
