<script>
  // The random button. There is only this one, in the player and on the pages, so they always say the same.
  import Icon from './Icon.svelte';
  let { state, next, word } = $props(); // state: '' off, 'list' this playlist, 'all' all playlists. word: with its name next to it
  const says = $derived({ '': 'off', list: 'this playlist', all: 'all playlists' }[state]);
</script>

<button class={['random', { side: !word }]} aria-label="Random: {says}" title="random: {says}" aria-pressed={!!state} onclick={next}><Icon name="any" />{#if word}{state === 'all' ? 'random all' : 'random'}{:else if state === 'all'}<i>all</i>{/if}</button>
