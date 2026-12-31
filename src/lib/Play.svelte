<script>
  // Play and pause, everywhere: <Play live={it plays} onclick={...} of="name of what it plays" class="..." />
  // A cover that plays gives its picture as the content, and sets the icon itself with the snippet's argument.
  import Icon from './Icon.svelte';
  let { live, of = '', children, class: look, ...rest } = $props();
  const says = $derived(live ? 'Pause' : 'Play'), icon = $derived(live ? 'pause' : 'go');
</script>

<button class={look} aria-label={of ? `${says} ${of}` : says} title={children ? undefined : says.toLowerCase()} {...rest}>{#if children}{@render children(icon)}{:else}<Icon name={icon} />{/if}</button>
