<script>
  // The rest of a band's page: records, songs, and the bands similar bands.
  import Cover from './Cover.svelte';
  import Button from './Button.svelte';
  import Play from './Play.svelte';
  import Story from './Story.svelte';
  import { ofBand, hasStory } from './stories.svelte.js';
  import Row from './Row.svelte';
  import Tile from './Tile.svelte';
  import { drag } from './drag.js';
  import Links from './Links.svelte';
  import In from './In.svelte';
  import { sourcesOfBand, moreOfBand } from './links.js';
  import { bandOf, recordsOf } from './bands.svelte.js';
  import { rabbit, alike } from './rabbit.svelte.js';
  import { songLook } from './looks.svelte.js';
  let { part, band, artists, all, player, pick, playList, rate, homesOf, lists, addLink } = $props();
  const key = $derived(band.songs[0].by);
  const records = $derived(recordsOf(band));
  const near = $derived.by(() => {
    const people = (bandOf(key).near || []).filter(([k]) => artists.has(k)).slice(0, 4).map(([k, who]) => [artists.get(k), `shares ${who}`]);
    const sound = rabbit.ready ? alike(key, all).filter((k) => !people.some(([a]) => a.songs[0].by === k)).map((k) => [artists.get(k), 'Similar sound']) : [];
    return [...people, ...sound].slice(0, part === 'around' ? 6 : 10);
  });
  const look = (r) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${band.name} ${r.title} full album`);
</script>

{#snippet links()}<Links sources={sourcesOfBand(band)} more={moreOfBand(band)} add={addLink} />{/snippet}
{#snippet face(r)}<Cover of={band.name + ' ' + r.title} look={r.songs[0] && songLook(r.songs[0])} size={130} /><span>{r.title}</span><small>{r.songs.length ? [r.year, r.songs.length === 1 ? '1 song' : `${r.songs.length} songs`].filter(Boolean).join(', ') : r.year ? r.year : ''}</small>{/snippet}
{#snippet shelf()}
  <h3>Records <small>{records.length}</small></h3>
  <div id="records">
    {#each records as r (r.title)}
      {#if r.songs.length}<Button plain onclick={() => pick(r.songs[0])} title="Play {r.title}">{@render face(r)}</Button>
      {:else}<a class="no" target="_blank" rel="noopener" href={look(r)} title="Search on YouTube">{@render face(r)}</a>{/if}
    {/each}
  </div>
{/snippet}

<main class="body">
  {#if part === 'around'}{#if records.length}{@render shelf()}{/if}
  {:else if records.length && hasStory(ofBand(band))}
    <!-- The records come right under the story, so a short one leaves no hole next to the links. -->
    <div class="two beside"><div><Story title="Me and {band.name}" about={ofBand(band)} />{@render shelf()}</div><div>{@render links()}</div></div>
  {:else}<Story title="Me and {band.name}" about={ofBand(band)} />{@render links()}{#if records.length}{@render shelf()}{/if}{/if}
  <!-- At full width, under both sides: next to the records they left a hole. -->
  <In {lists} />
  {#if part !== 'around'}
    <h3>Songs</h3>
    <div class="rows">{#each band.songs as s (s.id)}<Row song={s} {player} own play={pick} {rate} homes={homesOf(s).slice(0, 2)} />{/each}</div>
    {#if near.length}<h3>Similar Bands</h3><div class="shelf round" {@attach drag}>{#each near as [other, why] (other.n)}<Tile list={other} note={why} {player} play={playList} />{/each}</div>{/if}
  {:else if near.length}
    <h3>Similar Bands</h3>
    {#each near as [other, why] (other.n)}<div class="near"><a class="whose" href={other.n} tabindex="-1" aria-hidden="true"><Cover band={other.songs[0]} /></a><div><a href={other.n}>{other.name}</a><small>{why}</small></div><Play small live={player.plays(other)} of={other.name} onclick={() => playList(other)} /></div>{/each}
  {/if}
</main>
