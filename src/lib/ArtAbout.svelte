<script>
  // What the page Shoegaze Yourself does, in a box. At the top the same cat twice: as it was, and with the haze.
  import Modal from './Modal.svelte';
  import Icon from './Icon.svelte';
  import cat from './cat.webp';
  import haze from './cat-haze.webp';
  import { phone } from './phone.svelte.js';
  let { box = $bindable() } = $props();
  const THINGS = $derived([
    ['image', 'Your Photo', phone.on ? 'Choose one, or take one with the camera. It stays on your device.' : 'Choose one, drop it, paste it, or take one with the camera. It stays on your device.'],
    ['disc', 'The Looks', 'Most are named after a record and made to feel like it: Loveless, Souvlaki, Pipe Dreams.'],
    ['knob', 'The Haze', phone.on ? 'Swipe up for more haze, and to the side for another look. Hold to see the original.' : 'Drag to the right for more haze, and up for more blur. Hold to see the original.'],
    ['dice', 'The Dice', 'Colors and haze at random, for your photo.'],
    ['wand', 'Wallpapers', 'A new one every time, in the size of your screen.'],
    ['sneaker', 'The Shoe', 'Shoegaze bands look down at their pedals. While the shoe is on, your wallpapers can have guitars, pedals and hair.'],
  ]);
</script>

<Modal bind:box class="tour" title="Shoegaze Yourself" sub="Your photo, as if it were the cover of a shoegaze record.">
  <div class="cats" aria-hidden="true"><img src={cat} alt="" loading="lazy" /><img src={haze} alt="" loading="lazy" /></div>
  <dl>{#each THINGS as [icon, name, says] (icon)}<div><Icon name={icon} /><dt>{name}</dt><dd>{says}</dd></div>{/each}</dl>
  <p class="thanks">The cat is Chelsea. Photo by Stefan van der Walt.</p>
</Modal>
