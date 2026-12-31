<script>
  // Play and pause, everywhere: <Play live={it plays} onclick={...} of="name of what it plays" />. It is the big round button. small: the same without the color.
  // A cover that plays gives its picture as the content, and sets the icon itself with the snippet's argument.
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  let { live, of = '', small = false, waiting = false, children, ...rest } = $props();
  const says = $derived(live ? 'Pause' : 'Play'), icon = $derived(live ? 'pause' : 'go'), label = $derived(of ? `${says} ${of}` : says);
</script>

{#if children}<Button plain aria-label={label} {...rest}>{@render children(icon)}</Button>
{:else}<Round {icon} fill={!small} {waiting} aria-label={label} title={says.toLowerCase()} {...rest} />{/if}
