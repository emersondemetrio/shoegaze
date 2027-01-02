<script>
  // A cover with a name under it, for a playlist or a band. Both open it, and the small button on the cover plays it from here.
  import Cover from './Cover.svelte';
  import Icon from './Icon.svelte';
  import Play from './Play.svelte';
  import { listName } from './words.js';
  let { list, icon, player, play, note } = $props(); // note: shown in place of the number of songs
  const live = $derived(player.plays(list));
  const name = $derived(listName(list));
  const count = $derived(list.songs.length ? `${list.songs.length} ${list.songs.length === 1 ? 'song' : 'songs'}` : 'Nothing yet');
</script>

<div class={['tile', { now: player.isOn(list) }]}>
  <div class={['pic', { empty: !list.songs.length }]}><a href={list.n} tabindex="-1" aria-hidden="true"><Cover band={list.artist && list.songs[0]} of={list.artist ? undefined : 'list ' + (list.was || list.n)} size={130} />{#if Number(list.n)}<b>#{list.n}</b>{:else if icon}<Icon name={icon} />{/if}</a>
    {#if list.songs.length}<Play class="tp" {live} of={list.name} onclick={() => play(list)} />{/if}</div>
  <a href={list.n}>{name}</a><small>{note || list.says || count}</small>
</div>
