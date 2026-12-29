<script>
  // The rest of a band's page: records, songs, and the bands close to them.
  import Icon from './Icon.svelte';
  import Row from './Row.svelte';
  import { cover } from './covers.js';
  import { bandOf, recordsOf } from './bands.svelte.js';
  import { rabbit, alike } from './rabbit.svelte.js';
  let { band, artists, all, player, pick, playList, rate, homesOf } = $props();
  const key = $derived(band.songs[0].by);
  const records = $derived(recordsOf(band));
  const missed = $derived(records.filter((r) => !r.songs.length).length);
  const near = $derived.by(() => {
    const people = (bandOf(key).near || []).filter(([k]) => artists.has(k)).slice(0, 4).map(([k, who]) => [artists.get(k), `shares ${who}`]);
    const sound = rabbit.ready ? alike(key, all).filter((k) => !people.some(([a]) => a.songs[0].by === k)).map((k) => [artists.get(k), 'sounds alike']) : [];
    return [...people, ...sound].slice(0, 6);
  });
  const thin = $derived(band.songs.filter((s) => new Set(s.videos.filter((x) => !player.dead.has(x.v)).map((x) => x.v)).size < 2).length);
  const look = (r) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${band.name} ${r.title} full album`);
</script>

{#snippet face(r)}<canvas width="130" height="130" {@attach cover(band.name + ' ' + r.title)}></canvas><span>{r.title}</span><small>{r.songs.length ? [r.year, r.songs.length === 1 ? '1 song' : `${r.songs.length} songs`].filter(Boolean).join(', ') : r.year ? `${r.year}, never heard` : 'never heard'}</small>{/snippet}

<main class="body">
  {#if records.length}
    <h3>records <small>{records.length}{missed ? `, ${missed} you never heard` : ''}</small></h3>
    <div id="records">
      {#each records as r (r.title)}
        {#if r.songs.length}<button onclick={() => pick(r.songs[0])} title="play {r.title}">{@render face(r)}</button>
        {:else}<a class="no" target="_blank" rel="noopener" href={look(r)} title="look for it on youtube">{@render face(r)}</a>{/if}
      {/each}
    </div>
  {/if}
  <div class="two">
    <section>
      <h3>songs</h3>
      <div class="rows">{#each band.songs as s (s.id)}<Row song={s} {player} own play={pick} {rate} homes={homesOf(s).slice(0, 2)} />{/each}</div>
    </section>
    <section>
      {#if near.length}
        <h3>close to them</h3>
        {#each near as [other, why] (other.n)}<div class="near"><button aria-label="Play {other.name}" onclick={() => playList(other)}><canvas width="60" height="60" {@attach cover(other.songs[0].artist)}></canvas><Icon name="go" /></button><div><a href="#{other.n}">{other.name}</a><small>{why}</small></div></div>{/each}
      {/if}
      {#if thin}<p><b>{thin === 1 ? '1 song has' : `${thin} songs have`} no spare.</b> If the one video is deleted, {thin === 1 ? 'it goes' : 'they go'} silent. Buy {thin === 1 ? 'it' : 'them'} on bandcamp</p>{/if}
    </section>
  </div>
</main>
