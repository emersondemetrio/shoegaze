<script>
  // Finds artists, playlists and songs. Every word has to be there, in any order, accents or not.
  import Icon from './Icon.svelte';
  import SongRow from './SongRow.svelte';
  import { fold } from './catalog.js';
  let { all, lists, artists, song, player, visit, pick, rate } = $props();
  let box, input, text = $state('');
  const LIMIT = 60;

  const words = $derived(fold(text).split(' ').filter(Boolean));
  const has = (hay) => words.every((w) => hay.includes(w));
  // Names that start with what you typed come first.
  const rank = (name) => { const f = fold(name), q = words.join(' '); return f === q ? 0 : f.startsWith(q) ? 1 : ` ${f}`.includes(` ${q}`) ? 2 : 3; };
  const names = $derived([...artists.values()].map((a) => ({ list: a, text: `${fold(a.name)} ${a.songs[0].by}` })));
  const titles = $derived(lists.map((l) => ({ list: l, text: fold(l.name) })));
  const best = (some, n) => some.filter((x) => has(x.text)).sort((a, b) => rank(a.list.name) - rank(b.list.name) || b.list.songs.length - a.list.songs.length).slice(0, n).map((x) => x.list);
  const people = $derived(words.length ? best(names, 6) : []);
  const playlists = $derived(words.length ? best(titles, 4) : []);
  const songs = $derived(words.length ? all.filter((s) => has(s.text) && player.playable(s)).map((s) => [Math.min(rank(s.title), rank(s.name)), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) : []);
  // Two bands can have the same name. Then a song tells them apart.
  const twin = (l) => people.some((x) => x !== l && fold(x.name) === fold(l.name));
  const count = (l) => twin(l) ? l.songs[0].title : `${l.songs.length} ${l.songs.length === 1 ? 'song' : 'songs'}`;

  export function open() { box.showModal(); input.select(); }
  const go = (l) => { box.close(); visit(l); };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog id="search" bind:this={box} aria-label="Search" onclick={(e) => { if (e.target === box) box.close(); }}>
  <form class="top" onsubmit={(e) => { e.preventDefault(); input.blur(); }}>
    <Icon name="find" />
    <!-- svelte-ignore a11y_autofocus -->
    <input bind:this={input} bind:value={text} autofocus type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="artist, song, album" aria-label="Artist, song, album or playlist" />
    <button type="button" aria-label="Close" onclick={() => box.close()}><Icon name="close" /></button>
  </form>
  <div class="found" aria-live="polite">
    {#if people.length}
      <h3>artists</h3>
      {#each people as l (l.n)}<button class="line" onclick={() => go(l)}>{l.name}<small>{count(l)}</small></button>{/each}
    {/if}
    {#if playlists.length}
      <h3>playlists</h3>
      {#each playlists as l (l.n)}<button class="line" onclick={() => go(l)}>{l.name}<small>{count(l)}</small></button>{/each}
    {/if}
    {#if songs.length}
      <h3>songs</h3>
      <div id="found-songs">
        {#each songs.slice(0, LIMIT) as s (s.id)}<SongRow song={s} current={s === song} pick={(x) => { box.close(); pick(x); }} {rate} />{/each}
      </div>
      {#if songs.length > LIMIT}<p>{(songs.length - LIMIT).toLocaleString('en')} more. add a word to narrow it down.</p>{/if}
    {:else if words.length && !people.length && !playlists.length}
      <p>nothing with "{text.trim()}" here.</p>
    {/if}
  </div>
</dialog>
