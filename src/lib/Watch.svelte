<script>
  // The button of the video: the cover goes, and the player of YouTube (or SoundCloud, or Bandcamp) comes in its place, with the way to the source in it. Again: the cover is back. It is one switch for all songs.
  import Round from './Round.svelte';
  import { siteName } from './words.js';
  let { song, player, play } = $props();
  const here = $derived(player.song === song), on = $derived(player.watching);
  const site = $derived((here && player.where) || song.videos[0]?.on || 'youtube');
  const says = $derived(on ? 'Show the Cover' : `Show the ${siteName(site)} Player`);
  const click = () => { player.watch(!on); if (player.watching && (!here || player.kept)) play(); };
</script>

<Round class="watch" icon={site} lamp="red" {on} title={says} aria-label={says} aria-pressed={on} onclick={click} />
