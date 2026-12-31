<script module>
  let last = 'A'; // the way back leads to the letter you were on
</script>
<script>
  // A playlist: its name, play, and every song in it.
  import Icon from '../lib/Icon.svelte';
  import Top from '../lib/Top.svelte';
  import Row from '../lib/Row.svelte';
  import Sleeve from './Sleeve.svelte';
  let { list, songs, player, play, playSong, random, rate, keep, empty, aim, edit, add } = $props(); // list is null for all songs
  const name = $derived(list ? list.name : 'All songs'), own = $derived(!!list?.here);
  const on = $derived(player.list === list && songs.includes(player.song)), live = $derived(on && player.going);
  // Thousands of songs come one letter at a time.
  const letters = $derived(list ? [] : [...new Set(songs.map((s) => s.letter))]);
  let letter = $state(last);
  $effect.pre(() => { if (!list && aim) letter = last = aim.letter; }); // the letter of the song that plays
  const shown = $derived(list ? songs : songs.filter((s) => s.letter === letter));
</script>

<Top {name} {keep}>
  {#snippet sub()}{songs.length ? `${songs.length.toLocaleString('en')} ${songs.length === 1 ? 'song' : 'songs'}` : empty}{/snippet}
  {#snippet go()}
    {#if songs.length}<button class="p only" title={live ? 'pause' : 'play'} aria-label={live ? 'Pause' : 'Play'} onclick={play}><Icon name={live ? 'pause' : 'go'} /></button>
      {#if !list?.like}<button aria-pressed={on && player.shuffle === 'list'} onclick={random}><Icon name="any" />random</button>{/if}{/if}
    {#if own}<button onclick={edit}><Icon name="edit" />edit</button><button onclick={add}><Icon name="plus" />add songs</button>{/if}
  {/snippet}
  {#snippet side()}{#if songs.length}<Sleeve small {name} paint={'list ' + (list ? list.was || list.n : 'all')} {live} {play} />{/if}{/snippet}
</Top>
<main class="body">
  {#if letters.length}<nav id="letters" aria-label="Letters">{#each letters as l (l)}<button aria-current={l === letter || undefined} aria-label={l === '#' ? 'Other letters' : l} onclick={() => { letter = last = l; }}>{l}</button>{/each}</nav>{/if}
  <div class="rows">{#each shown as s (s.id)}<Row song={s} {player} play={playSong} {rate} note={list?.note?.(s)} />{/each}</div>
</main>
