<script>
  // Every round button with an icon: <Round icon="next" aria-label="Next song" onclick={...} />. With href it is a link.
  // on: lights it up in the color of the look. dot: a dot under it too, for icons that look the same on and off, because in a gray look a color says nothing.
  // Its size is one number, --r, so it is always a circle. How it looks is .i in style.css, and only there.
  import Icon from './Icon.svelte';
  let { icon, on = false, dot = false, class: look, children, ...rest } = $props();
</script>

<svelte:element this={rest.href ? 'a' : 'button'} class={['i', look, { set: on, dot: on && dot }]} type={rest.href ? undefined : 'button'} {...rest}>{#if children}{@render children()}{:else}<Icon name={icon} />{/if}</svelte:element>
