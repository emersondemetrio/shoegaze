<script>
  // Every other button: <Button icon="any" onclick={...}>random</Button>. With href it is a link.
  // danger: it takes something away from everybody, so it is red.
  // plain: no shape of its own, for a cover, a title or a row that can be pressed.
  import Icon from './Icon.svelte';
  let { icon, plain = false, danger = false, class: look, children, ...rest } = $props();
</script>

<svelte:element this={rest.href ? 'a' : 'button'} class={[!plain && 'btn', { danger }, look]} {...rest}>{#if icon}<Icon name={icon} />{/if}{@render children?.()}</svelte:element>
