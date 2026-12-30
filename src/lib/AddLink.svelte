<script>
  // A link to a page of a band, for everybody. Only the admin adds them.
  import { addPage } from './bands.svelte.js';
  let box, band = $state.raw(null), text = $state(''), wrong = $state('');
  export function open(b) { band = b; text = wrong = ''; box.showModal(); }
  function save(e) {
    e.preventDefault();
    if (addPage(band.songs[0].by, text)) box.close(); else wrong = 'paste a link that starts with https://';
  }
</script>

<dialog class="paste" bind:this={box} aria-label="Add a link">
  {#if band}<form onsubmit={save}>
    <h2>{band.name}</h2>
    <input type="text" inputmode="url" bind:value={text} placeholder="bandcamp, youtube, instagram, their site" aria-label="Link to a page of the band" />
    <p role="alert">{wrong}</p>
    <div><button type="button" onclick={() => box.close()}>cancel</button><button type="submit">save</button></div>
  </form>{/if}
</dialog>
