<script>
  // The vinyl itself, in the colors of a mood: its sky, two smears in the grooves, grain and shine. It fills what it is in, which sets --s, its size.
  import MoodSky from './MoodSky.svelte';
  let { of } = $props();
</script>

<span class="turn2" data-of={of}><MoodSky {of} /><i></i></span>
<span class="shine"></span>
