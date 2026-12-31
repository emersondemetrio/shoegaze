<script>
  // A link to a page of a band, for everybody. Only the admin adds them.
  import LinkBox from './LinkBox.svelte';
  import { addPage } from './bands.svelte.js';
  let box, band = $state.raw(null), text = $state(''), wrong = $state('');
  export function open(b) { band = b; text = wrong = ''; box.showModal(); }
  function save(e) {
    e.preventDefault();
    if (addPage(band.songs[0].by, text)) box.close(); else wrong = 'Paste a link that starts with https://';
  }
</script>

<LinkBox bind:box bind:text name={band?.name} {wrong} {save} says="Link to a Page of the Band" hint="Bandcamp, YouTube, Instagram, their site" />
