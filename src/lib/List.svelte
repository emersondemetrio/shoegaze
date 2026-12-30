<script module>
  let last = 'A'; // the way back leads to the letter you were on
</script>
<script>
  // A playlist: its name, play, and every song in it.
  import Icon from './Icon.svelte';
  import Top from './Top.svelte';
  import Row from './Row.svelte';
  let { list, songs, player, play, playSong, random, rate, keep, empty, aim } = $props(); // list is null for A to Z
  const live = $derived(player.going && player.list === list && songs.includes(player.song));
  const count = (n) => `${n.toLocaleString('en')} ${n === 1 ? 'song' : 'songs'}`;
  // Thousands of songs come one letter at a time.
  const letters = $derived(list ? [] : [...new Set(songs.map((s) => s.letter))]);
  let letter = $state(last);
  $effect.pre(() => { if (!list && aim) letter = last = aim.letter; }); // the letter of the song that plays
  const shown = $derived(list ? songs : songs.filter((s) => s.letter === letter));
</script>

<Top name={list ? list.name : 'All songs'} {keep}>
  {#snippet sub()}{songs.length ? count(songs.length) : empty}{/snippet}
  {#snippet go()}{#if songs.length}
    <button class="p" onclick={play}><Icon name={live ? 'pause' : 'go'} />{live ? 'pause' : 'play'}</button>
    {#if !list?.like}<button role="switch" aria-checked={player.shuffle === 'list'} title="random songs from the playlist" onclick={() => random(player.shuffle === 'list' ? '' : 'list')}><Icon name="any" />random</button>{/if}
  {/if}{/snippet}
</Top>

{#snippet rows()}
  {#if letters.length}<nav id="letters" aria-label="Letters">{#each letters as l (l)}<button aria-current={l === letter || undefined} aria-label={l === '#' ? 'Other letters' : l} onclick={() => { letter = last = l; }}>{l}</button>{/each}</nav>{/if}
  <div class="rows">{#each shown as s (s.id)}<Row song={s} {player} play={playSong} {rate} note={list?.note?.(s)} />{/each}</div>
{/snippet}
<main class="body">{@render rows()}</main>
