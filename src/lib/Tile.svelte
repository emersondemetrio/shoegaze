<script>
  // A cover with a name under it, for a playlist or a band. The cover plays, the name opens.
  import Cover from './Cover.svelte';
  import Icon from './Icon.svelte';
  import Play from './Play.svelte';
  import { cover } from './covers.js';
  let { list, icon, player, play, note } = $props(); // note: shown in place of the number of songs
  const live = $derived(player.going && player.list === list);
  const count = $derived(list.songs.length ? `${list.songs.length} ${list.songs.length === 1 ? 'song' : 'songs'}` : 'Nothing yet');
</script>

<div class={['tile', { now: player.list === list && !!player.song }]}>
  <Play {live} of={list.name} disabled={!list.songs.length} onclick={() => play(list)}>{#snippet children(go)}<Cover of={list.artist ? list.songs[0].artist : 'list ' + (list.was || list.n)} size={130} />{#if Number(list.n)}<b>#{list.n}</b>{:else if icon}<Icon name={icon} />{/if}<i><Icon name={go} /></i>{/snippet}</Play>
  <a href={list.n}>{Number(list.n) ? `Compilation #${list.n}` : list.name}</a><small>{note || list.says || count}</small>
</div>
