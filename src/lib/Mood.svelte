<script>
  // A mood as a box with its own sky, its name, and its record coming in from the side: <Mood of="hazy" href="its page" live={it plays} onclick={play it} />.
  // The box opens the page of the mood, and the small button on it plays. Without a page, like YOLO, the whole box is the button.
  // While it plays, the record comes further in and turns. YOLO has a white guitar in place of the record.
  import Play from './Play.svelte';
  import Pressed from './Pressed.svelte';
  import MoodSky from './MoodSky.svelte';
  import Round from './Round.svelte';
  import guitar from './guitar.webp';
  import { title } from './words.js';
  let { of, live = false, on = false, another, href, onclick, ...rest } = $props(); // another: All Songs has a second button, for another song at random. on: it is what plays
  const name = $derived({ any: 'All Songs', yolo: 'YOLO' }[of] || title(of));
</script>

{#snippet inside()}<span class="sky1"><MoodSky {of} /></span><b>{name}</b>{#if of === 'yolo'}<img class="guitar" src={guitar} alt="" draggable="false" />{:else}<span class="press"><Pressed {of} /></span>{/if}{/snippet}

<div class={['cell', { on }]}>
  {#if href}<a class={['moodbox', { live }]} data-of={of} {href} {...rest}>{@render inside()}</a><Play class="pp" {live} of={name} {onclick} />
  {:else}<Play class={['moodbox', { live }]} data-of={of} {live} of={name} {onclick} {...rest}>{#snippet children()}{@render inside()}{/snippet}</Play>{/if}
  {#if another}<Round class="again" icon="any" title="Another Song" aria-label="Another Song at Random" onclick={another} />{/if}</div>
