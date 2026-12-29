<script>
  // The bands you follow.
  import Icon from './Icon.svelte';
  import { follows, bandOf, wakeBands } from './bands.svelte.js';
  import { paint } from './skies.js';
  let { artists, visit } = $props();
  let box, up = $state(false);
  export function open() { wakeBands(); up = true; box.showModal(); }
  const bands = $derived(up ? [...artists.values()].filter((a) => follows(a.songs[0].by)).sort((a, b) => follows(b.songs[0].by).localeCompare(follows(a.songs[0].by))) : []);
  const sky = (name) => (canvas) => { paint(canvas, name); };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog id="follows" bind:this={box} aria-label="Bands I follow" onclose={() => { up = false; }} onclick={(e) => { if (e.target === box) box.close(); }}>
  <div class="head"><h2>Bands I follow</h2><button aria-label="Close" onclick={() => box.close()}><Icon name="close" /></button></div>
  {#each bands as a (a.n)}<button class="b" onclick={() => { box.close(); visit(a); }}><canvas width="60" height="60" {@attach sky(a.songs[0].artist)}></canvas><span>{a.name}<small>{bandOf(a.songs[0].by).place || `${a.songs.length} ${a.songs.length === 1 ? 'song' : 'songs'}`}</small></span></button>
  {:else}<p>press follow on a band's page and it lands here</p>{/each}
</dialog>
