<script>
  // One line of a list on a phone: a cover, a name, something small under it. With href it is a link, with onclick a button, with neither only a line.
  // tick: a circle at the end that says if it is on. What the line holds comes after it, like a play button.
  import Button from '../lib/Button.svelte';
  import Cover from '../lib/Cover.svelte';
  import Icon from '../lib/Icon.svelte';
  let { paint, song, band, icon, letter, round, name, small, tick, empty = '', class: look, children, face, ...rest } = $props();
</script>

{#snippet inner()}{#if face}{@render face()}{:else}<span class={['c', { round, plus: !paint && !song }]}>{#if song}<Cover {song} />{:else if paint}<Cover of={paint} {band} />{/if}{#if icon}<Icon name={icon} />{:else if letter}<b>{letter}</b>{/if}</span>{/if}<span class="n"><b>{name}</b>{#if small}<small>{small}</small>{/if}</span>{#if tick !== undefined}<i class={['tick', { set: tick }]}>{#if tick || empty}<Icon name={tick ? 'check' : empty} />{/if}</i>{/if}{/snippet}

<div class={['prow', look]}>{#if rest.href || rest.onclick}<Button plain class="main" aria-pressed={tick} {...rest}>{@render inner()}</Button>{:else}<div class="main">{@render inner()}</div>{/if}{@render children?.()}</div>
