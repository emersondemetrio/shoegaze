<script>
  // A mood as a box with its own sky, its name, and its record coming in from the side: <Mood of="hazy" live={it plays} onclick={...} />.
  // While it plays, the record comes further in and turns.
  import Play from './Play.svelte';
  import Pressed from './Pressed.svelte';
  import MoodSky from './MoodSky.svelte';
  let { of, live = false, ...rest } = $props();
  const name = $derived({ any: 'any song', yolo: 'YOLO' }[of] || of);
</script>

<Play class={['moodbox', { live }]} data-of={of} {live} of={name} {...rest}>
  {#snippet children()}<span class="sky1"><MoodSky {of} /></span><b>{name}</b><span class="press"><Pressed {of} /></span>{/snippet}
</Play>
