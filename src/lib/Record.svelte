<script>
  import Icon from './Icon.svelte';
  import { covers, seed, paint } from './skies.js';
  import { colors } from './colors.svelte.js';
  let { song, front, onclick } = $props();
  const n = $derived(seed(song.artist));
  const size = matchMedia('(max-width:600px)').matches ? 104 : 150;
  // One sky per idle moment, so swiping stays smooth on a phone.
  const sky = (canvas) => {
    void colors.name;
    const job = (window.requestIdleCallback || setTimeout)(() => paint(canvas, song.artist), { timeout: 400 });
    return () => (window.cancelIdleCallback || clearTimeout)(job);
  };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="rec" {onclick}>
  <div class="disc" style:--c={['#ac6ca0', '#7b8eb7', '#d36a83', '#f8574e'][n % 4]}></div>
  <div class="cover" style:background="rgb({(colors.name, covers())[n % 7][1]})">
    <canvas width={size} height={size} {@attach sky}></canvas>
    <b class={{ long: song.name.length > 16 }}>{song.name}</b><span>{song.title}</span>
    {#if front}<i class="badge"><Icon name="go" /></i>{/if}
  </div>
</div>
