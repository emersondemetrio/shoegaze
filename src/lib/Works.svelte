<script>
  // The rest of a band's page: records, songs, and the bands close to them.
  import Icon from './Icon.svelte';
  import Marks from './Marks.svelte';
  import { bandOf, recordsOf } from './bands.svelte.js';
  import { rabbit, alike } from './rabbit.svelte.js';
  import { paint } from './skies.js';
  let { band, artists, all, player, pick, visit, rate, homesOf, toPlaylist } = $props();
  const key = $derived(band.songs[0].by);
  const records = $derived(recordsOf(band));
  const missed = $derived(records.filter((r) => !r.songs.length).length);
  const near = $derived.by(() => {
    const people = (bandOf(key).near || []).filter(([k]) => artists.has(k)).slice(0, 4).map(([k, who]) => [artists.get(k), `shares ${who}`]);
    const sound = rabbit.ready ? alike(key, all).filter((k) => !people.some(([a]) => a.songs[0].by === k)).map((k) => [artists.get(k), 'sounds alike']) : [];
    return [...people, ...sound].slice(0, 6);
  });
  const thin = $derived(band.songs.filter((s) => new Set(s.videos.filter((x) => !player.dead.has(x.v)).map((x) => x.v)).size < 2).length);
  const sky = (name) => (canvas) => { paint(canvas, name); };
  const look = (r) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${band.name} ${r.title} full album`);
</script>

{#snippet face(r)}<canvas width="130" height="130" {@attach sky(band.name + ' ' + r.title)}></canvas>{r.title}<small>{r.songs.length ? [r.year, r.songs.length === 1 ? '1 song' : `${r.songs.length} songs`].filter(Boolean).join(', ') : r.year ? `${r.year}, never heard` : 'never heard'}</small>{/snippet}

<div id="works">
  {#if records.length}
    <h2>records <small>{records.length}{missed ? `, ${missed} you never heard` : ''}</small></h2>
    <div id="records">
      {#each records as r (r.title)}
        {#if r.songs.length}<button onclick={() => pick(r.songs[0])} title="play {r.title}">{@render face(r)}</button>
        {:else}<a class="no" target="_blank" rel="noopener" href={look(r)} title="look for it on youtube">{@render face(r)}</a>{/if}
      {/each}
    </div>
  {/if}
  <div class="two">
    <section>
      <h2>songs</h2>
      <div id="band-songs">
        {#each band.songs as s, i (s.id)}
          <div class="row">
            <button class="pick" aria-current={s === player.song || undefined} onclick={() => pick(s)}><i>{i + 1}</i><div>{s.title}<small>{s.album || ''}</small></div></button>
            <span class="in">{#each homesOf(s).slice(0, 2) as p (p.n)}<button title="go to its record in {p.name}" onclick={() => toPlaylist(s, p)}>{p.name.replace('Shoegaze Compilation ', '')}</button>{/each}</span>
            <Marks song={s} {rate} />
          </div>
        {/each}
      </div>
    </section>
    <section id="near">
      {#if near.length}
        <h2>close to them</h2>
        {#each near as [other, why] (other.n)}<button onclick={() => visit(other)}><canvas width="60" height="60" {@attach sky(other.songs[0].artist)}></canvas><span>{other.name}<small>{why}</small></span></button>{/each}
      {/if}
      {#if thin}<p><b>{thin === 1 ? '1 song has' : `${thin} songs have`} no spare.</b> If the one video is deleted, {thin === 1 ? 'it goes' : 'they go'} silent. Buy {thin === 1 ? 'it' : 'them'} on bandcamp</p>{/if}
    </section>
  </div>
</div>
