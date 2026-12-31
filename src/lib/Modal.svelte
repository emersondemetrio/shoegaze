<script>
  // Every box that comes up over the page: <Modal bind:box title="Mood" sub="any" {song}>...</Modal>. From below on a phone, in the middle on a computer.
  // The page behind goes out of focus. Its top is the cover of the song, or the colors of the site, and the name lies on it, like on every page.
  // A click outside, the cross, Escape or a swipe down closes it.
  import Cover from './Cover.svelte';
  import Round from './Round.svelte';
  import { cover } from './covers.js';
  import { longest } from '../phone/skyline.js';
  let { box = $bindable(), song, title, sub, look, face, children, class: kind, onclick, ...rest } = $props(); // look: the colors of the cover. face: a picture before the name
  let from = null;
  const start = (e) => { from = box.scrollTop > 0 || e.touches.length > 1 || e.target.closest('.grader,input,textarea,.covers1') ? null : e.touches[0]; };
  const end = (e) => { if (!from) return; const t = e.changedTouches[0], x = t.clientX - from.clientX, y = t.clientY - from.clientY; from = null; if (y > 70 && y > 1.6 * Math.abs(x)) box.close(); };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog class={['modal', kind]} bind:this={box} aria-label={title} onclick={(e) => { if (e.target === box) box.close(); onclick?.(e); }} ontouchstart={start} ontouchend={end} {...rest}>
  <div class="in">
    <div class="air" aria-hidden="true">{#key song?.id + look}{#if song}<Cover {song} {look} album size={160} />{:else}<canvas width="160" height="160" {@attach cover('modal', true)}></canvas>{/if}{/key}</div>
    <Round class="shut" icon="close" aria-label="Close" onclick={() => box.close()} />
    <header>{@render face?.()}<div><h2 style:--word={longest(title || '')}>{title}</h2>{#if sub}<p>{sub}</p>{/if}</div></header>
    {@render children?.()}
  </div>
</dialog>
