<script>
  // What we know about a band, and every place where it lives. Unknown places are a search away.
  import Icon from './Icon.svelte';
  import { icons as icons } from './icons.js';
  import { bandOf, pagesOf, addPage, wakeBands } from './bands.svelte.js';
  let { band, short } = $props(); // the list of the band's songs
  const key = $derived(band.songs[0].by);
  const about = $derived(bandOf(key)), pages = $derived(pagesOf(key));
  const years = $derived(about.from && about.to ? (about.from === about.to ? about.from : `${about.from} to ${about.to}`) : about.from ? `since ${about.from}` : about.to ? `until ${about.to}` : about.over ? 'not together anymore' : '');
  const searches = $derived.by(() => {
    const a = encodeURIComponent(band.name), has = (site) => pages.some(([name]) => name === site);
    return [['bandcamp', `https://bandcamp.com/search?q=${a}&item_type=b`], ['spotify', `https://open.spotify.com/search/${a}/artists`], ['youtube', `https://www.youtube.com/results?search_query=${encodeURIComponent(band.name + ' shoegaze')}`],
      ['instagram', `https://www.google.com/search?q=${encodeURIComponent(`${band.name} shoegaze band instagram`)}`]].filter(([site]) => !has(site));
  });
  let box, text = $state(''), wrong = $state('');
  $effect(() => { wakeBands(); });
  const ask = () => { text = wrong = ''; box.showModal(); };
  function save(e) {
    e.preventDefault();
    if (addPage(key, text)) box.close(); else wrong = 'paste a link that starts with https://';
  }
</script>

<div class="band">
  {#if about.place || years}<p>{[about.place, years].filter(Boolean).join(', ')}</p>{/if}
  <div class="pages">
    {#each pages as [name, url] (url)}<a target="_blank" rel="noopener" href={url}><Icon name={icons[name] ? name : 'site'} />{name}</a>{/each}
    {#if !short}<button onclick={ask}>{pages.length ? 'add another page' : 'add their page'}</button>{/if}
  </div>
  {#if !short && searches.length}<div class="look">look for them on {#each searches as [name, url] (name)}<a target="_blank" rel="noopener" href={url}><Icon {name} />{name}</a>{/each}</div>{/if}
</div>

<dialog class="paste" bind:this={box} aria-label="Add a page of {band.name}">
  <form onsubmit={save}>
    <h2>{band.name}</h2>
    <input type="text" inputmode="url" bind:value={text} placeholder="bandcamp, youtube, instagram, their site" aria-label="Link to a page of the band" />
    <p role="alert">{wrong}</p>
    <div><button type="button" onclick={() => box.close()}>cancel</button><button type="submit">save</button></div>
  </form>
</dialog>
