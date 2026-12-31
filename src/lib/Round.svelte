<script>
  // Every round button: <Round icon="next" aria-label="Next Song" onclick={...} />. With href it is a link. as="i" is only the picture of one, inside a bigger button.
  // on: lights it up in the color of the look. lamp: the icon is a lamp, dim when it is off and lit from inside when it is on, in this color: red, warm, cool, pink, or page (where you are).
  // fill: the big one that plays. waiting: the ring around it.
  // Its size is one number, --r, so it is always a circle. How it looks is .i in style.css, and only there.
  import { fade } from 'svelte/transition';
  import Icon from './Icon.svelte';
  import Ring from './Ring.svelte';
  let { icon, on = false, lamp = '', fill = false, waiting = false, as = '', class: look, children, ...rest } = $props();
  const tag = $derived(as || (rest.href ? 'a' : 'button'));
</script>

{#snippet face()}{#if children}{@render children()}{:else}<Icon name={icon} />{/if}{/snippet}
<!-- The light is a second icon on top. Only its opacity moves, so it comes and goes slowly and nothing jumps. -->
<svelte:element this={tag} class={['i', look, lamp && `lamp ${lamp}`, { set: on, fill }]} type={tag === 'button' ? 'button' : undefined} {...rest}>{@render face()}{#if lamp && on}<span class="light" transition:fade={{ duration: 1000 }}>{@render face()}</span>{/if}{#if waiting}<Ring />{/if}</svelte:element>
