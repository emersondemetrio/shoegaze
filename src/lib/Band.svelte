<script>
  // The top of a band's page: who they are, play, follow, and every place where they live online.
  import Icon from './Icon.svelte';
  import { icons } from './icons.js';
  import { bandOf, pagesOf, addPage, follows, toggleFollow } from './bands.svelte.js';
  let { band, playing, similar, play, rabbit, keep } = $props(); // band is the list of its songs
  const key = $derived(band.songs[0].by);
  const about = $derived(bandOf(key)), pages = $derived(pagesOf(key));
  const years = $derived(about.from && about.to ? (about.from === about.to ? about.from : `${about.from} to ${about.to}`) : about.from ? `since ${about.from}` : about.to ? `until ${about.to}` : about.over ? 'not together anymore' : '');
  const line = $derived([[about.place, years].filter(Boolean).join(', '), `${band.songs.length} ${band.songs.length === 1 ? 'song' : 'songs'} here`].filter(Boolean).join('. '));
  // The four that matter are always there. A dim one is a search, because nobody saved the page yet.
  const homes = $derived.by(() => {
    const a = encodeURIComponent(band.name), has = (site) => pages.some(([name]) => name === site);
    const look = [['bandcamp', `https://bandcamp.com/search?q=${a}&item_type=b`], ['youtube', `https://www.youtube.com/results?search_query=${encodeURIComponent(band.name + ' shoegaze')}`], ['spotify', `https://open.spotify.com/search/${a}/artists`],
      ['instagram', `https://www.google.com/search?q=${encodeURIComponent(`${band.name} shoegaze band instagram`)}`]].filter(([site]) => !has(site)).map(([site, url]) => [site, url, true]);
    return [...pages.slice(0, 7), ...look];
  });
  let box, text = $state(''), wrong = $state('');
  const ask = () => { text = wrong = ''; box.showModal(); };
  function save(e) {
    e.preventDefault();
    if (addPage(key, text)) box.close(); else wrong = 'paste a link that starts with https://';
  }
</script>

<section id="band" aria-label={band.name}>
  <div>
    <h2 class={{ long: band.name.length > 12, longer: band.name.length > 22 }}>{band.name}</h2>
    <p>{line}</p>
    <div class="go">
      <button class="p" onclick={play}><Icon name={playing ? 'pause' : 'go'} />{playing ? 'pause' : 'play'}</button>
      <button aria-pressed={similar} title="follow the rabbit: songs that sound like them" onclick={rabbit}><Icon name="rabbit" />similar</button>
      <button aria-pressed={!!follows(key)} onclick={() => toggleFollow(key)}><Icon name={follows(key) ? 'starred' : 'star'} />{follows(key) ? 'following' : 'follow'}</button>
    </div>
    {#if keep.count}<a class="keep" target="_blank" rel="noopener" href={keep.url}>{keep.count} {keep.count === 1 ? 'change' : 'changes'} only in this browser. keep on github</a>{/if}
  </div>
  <div class="homes">
    {#each homes as [name, url, look] (url)}<a class={{ look }} target="_blank" rel="noopener" href={url} title={look ? `look for them on ${name}` : name} aria-label={look ? `Look for them on ${name}` : name}><Icon name={icons[name] ? name : 'site'} /><span>{name}</span></a>{/each}
    <button onclick={ask} title="add a page" aria-label="Add a page of {band.name}"><Icon name="plus" /><span>add a page</span></button>
  </div>
</section>

<dialog class="paste" bind:this={box} aria-label="Add a page of {band.name}">
  <form onsubmit={save}>
    <h2>{band.name}</h2>
    <input type="text" inputmode="url" bind:value={text} placeholder="bandcamp, youtube, instagram, their site" aria-label="Link to a page of the band" />
    <p role="alert">{wrong}</p>
    <div><button type="button" onclick={() => box.close()}>cancel</button><button type="submit">save</button></div>
  </form>
</dialog>
