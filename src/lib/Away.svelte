<script>
  // Another device of yours has the sound. says: where it is. Without it, the button that brings the music to this one.
  import Icon from './Icon.svelte';
  import Round from './Round.svelte';
  let { player, says = false, ...rest } = $props();
  const where = $derived({ computer: 'Your Computer', phone: 'Your Phone', tablet: 'Your Tablet', tab: 'Another Tab' }[player.away] ?? 'Another Device');
</script>

{#if player.away}
  {#if says}<span class="sounds"><Icon name="devices" />{says === 'short' ? '' : 'Playing '}{says === 'short' ? 'On' : 'on'} {where}</span>
  {:else}<Round lamp="cool" on icon="devices" class="bring" aria-label="Play Here" title="Play Here" onclick={player.bring} {...rest} />{/if}
{/if}
