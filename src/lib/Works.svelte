<script>
  // The rest of a band's page: records, songs, and the bands similar bands.
  import Icon from './Icon.svelte';
  import Row from './Row.svelte';
  import Tile from './Tile.svelte';
  import { cover } from './covers.js';
  import { bandOf, recordsOf } from './bands.svelte.js';
  import { rabbit, alike } from './rabbit.svelte.js';
  let { part, band, artists, all, player, pick, playList, rate, homesOf } = $props();
  const key = $derived(band.songs[0].by);
  const records = $derived(recordsOf(band));
  const near = $derived.by(() => {
    const people = (bandOf(key).near || []).filter(([k]) => artists.has(k)).slice(0, 4).map(([k, who]) => [artists.get(k), `shares ${who}`]);
    const sound = rabbit.ready ? alike(key, all).filter((k) => !people.some(([a]) => a.songs[0].by === k)).map((k) => [artists.get(k), 'similar sound']) : [];
    return [...people, ...sound].slice(0, part === 'around' ? 6 : 10);
  });
  const look = (r) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${band.name} ${r.title} full album`);
</script>

{#snippet face(r)}<canvas width="130" height="130" {@attach cover(band.name + ' ' + r.title)}></canvas><span>{r.title}</span><small>{r.songs.length ? [r.year, r.songs.length === 1 ? '1 song' : `${r.songs.length} songs`].filter(Boolean).join(', ') : r.year ? r.year : ''}</small>{/snippet}

<main class="body">
  {#if records.length}
    <h3>records <small>{records.length}</small></h3>
    <div id="records">
      {#each records as r (r.title)}
        {#if r.songs.length}<button onclick={() => pick(r.songs[0])} title="play {r.title}">{@render face(r)}</button>
        {:else}<a class="no" target="_blank" rel="noopener" href={look(r)} title="search on youtube">{@render face(r)}</a>{/if}
      {/each}
    </div>
  {/if}
  {#if part !== 'around'}
    <h3>songs</h3>
    <div class="rows">{#each band.songs as s (s.id)}<Row song={s} {player} own play={pick} {rate} homes={homesOf(s).slice(0, 2)} />{/each}</div>
    {#if near.length}<h3>similar bands</h3><div class="shelf round">{#each near as [other, why] (other.n)}<Tile list={other} note={why} {player} play={playList} />{/each}</div>{/if}
  {:else if near.length}
    <h3>similar bands</h3>
    {#each near as [other, why] (other.n)}<div class="near"><button aria-label="Play {other.name}" onclick={() => playList(other)}><canvas width="60" height="60" {@attach cover(other.songs[0].artist)}></canvas><Icon name="go" /></button><div><a href="#{other.n}">{other.name}</a><small>{why}</small></div></div>{/each}
  {/if}
</main>
