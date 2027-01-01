<script>
  import Icon from './Icon.svelte';
  import Pressed from './Pressed.svelte';
  import { tones, seed, paint } from './skies.js';
  import { spot } from './spot.js';
  import { songLook } from './looks.svelte.js';
  let { song, front, mood, video, onclick } = $props(); // mood: the vinyl is in its colors. video: it lies on this cover
  const n = $derived(seed(song.artist)), look = $derived(songLook(song));
  const size = matchMedia('(max-width:600px)').matches ? 104 : 150;
  // One sky per idle moment, so swiping stays smooth on a phone.
  const sky = (canvas) => {
    const job = (window.requestIdleCallback || setTimeout)(() => paint(canvas, song.artist, false, look), { timeout: 400 });
    return () => (window.cancelIdleCallback || clearTimeout)(job);
  };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="rec" {onclick}>
  <div class={['disc', { tinted: mood }]} style:--c={['#ac6ca0', '#7b8eb7', '#d36a83', '#f8574e'][n % 4]}>{#if mood}<Pressed of={mood} />{/if}</div>
  <div class="cover" style:background="rgb({tones(song.artist, false, look)[1].map(Math.round)})">
    <canvas width={size} height={size} {@attach sky}></canvas>
    <b class={{ long: song.name.length > 16 }}>{song.name}</b><span>{song.title}</span>
    {#if front}<i class="badge"><Icon name="go" /></i>{/if}
  </div>
  {#if video}<i class="on-tv" {@attach spot()}></i>{/if}
</div>
