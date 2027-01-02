<script>
  // The first page of the Yellow Book: what it is, and the ways in. By letter, or anywhere, on a band by chance.
  import { onMount } from 'svelte';
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import { LETTERS, askWorld, bookLink, chance, letterOf, listings } from './book.js';
  import { go } from './road.js';
  import './book.css';
  let { bands, missing, phone = false } = $props();
  let scene = $state.raw([]);
  const all = $derived(listings(bands, missing, scene)), n = (x) => x.toLocaleString('en');
  onMount(async () => { scene = await askWorld(); });
  const anywhere = () => { const x = all[Math.floor(Math.random() * all.length)]; chance.by = x.by; go(bookLink(letterOf(x.key))); };
</script>

<div class={['ybook', 'intro', { phone }]}>
  <div class="leaf on"><section>
    <h2>The Yellow Book</h2>
    <p class="lead">Every shoegaze band we could find, from A to Z. {n(all.length)} of them so far.</p>
    <div class="guide3">
      <div class="call big"><b>Whirr</b><i></i><u>{bands.find((a) => a.name === 'Whirr')?.songs.length ?? 17}</u></div>
      <p>This band is here. The number is how many songs, and the name opens its page.</p>
      <div class="call"><b>A Band We Don't Have</b><i></i><em>Find out</em></div>
      <p>We only know the name. It opens a search on Google.</p>
    </div>
    <Button plain class="ad dark" onclick={anywhere}><strong><Icon name="any" />Open It Anywhere</strong><span>A random page, a random band.</span></Button>
  </section></div>
  <nav aria-label="Letters"><a class="index here" href="book" aria-current="page" title="Index" aria-label="Index">i</a>{#each LETTERS as l (l)}<a href={bookLink(l)}>{l}</a>{/each}</nav>
</div>
