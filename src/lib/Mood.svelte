<script>
  // A mood as a box with its own sky, its name, and its record coming in from the side: <Mood of="hazy" live={it plays} onclick={...} />.
  // While it plays, the record comes further in and turns. YOLO has a white guitar in place of the record.
  import Play from './Play.svelte';
  import Pressed from './Pressed.svelte';
  import MoodSky from './MoodSky.svelte';
  import guitar from './guitar.webp';
  import { title } from './words.js';
  let { of, live = false, ...rest } = $props();
  const name = $derived({ any: 'Any Song', yolo: 'YOLO' }[of] || title(of));
</script>

<Play class={['moodbox', { live }]} data-of={of} {live} of={name} {...rest}>
  {#snippet children()}<span class="sky1"><MoodSky {of} /></span><b>{name}</b>{#if of === 'yolo'}<img class="guitar" src={guitar} alt="" draggable="false" />{:else}<span class="press"><Pressed {of} /></span>{/if}{/snippet}
</Play>
