<script>
  // The same buttons on Playlists, Bands, Compilations and All Songs, in the same place.
  import Round from '../lib/Round.svelte';
  let { at, make } = $props();
  const TABS = [['library', 'lib', 'Playlists'], ['bands', 'people', 'Bands'], ['compilations', 'disc', 'Compilations'], ['all', 'list', 'All Songs']];
</script>

{#each TABS as [to, name, says] (to)}<Round lamp="page" on={to === at} icon={name} href={to} title={says} aria-label={says} aria-current={to === at ? 'page' : undefined} />{/each}
<Round icon="plus" title="New Playlist" aria-label="New Playlist" onclick={make} />
