<script>
  // A knob: a round button that has positions. <Knob steps={3} at={1} on icon="any" aria-label="Random" onclick={...} />
  import Round from './Round.svelte';
  import Dial from './Dial.svelte';
  import Icon from './Icon.svelte';
  let { steps, at, on, cool, icon, class: look, children, ...rest } = $props();
</script>

<Round class={['knob', look, { on }]} {...rest}><Dial {steps} {at} {on} {cool} /><span>{#if children}{@render children()}{:else}<Icon name={icon} />{/if}</span></Round>
