<script>
  // The two knobs of the player. random: off, this list, all songs. repeat: none, this song, the playlist. Names and positions are only written here.
  import Knob from './Knob.svelte';
  let { what, player, ...rest } = $props();
  const MODES = {
    random: { at: ['', 'list', 'all'], says: ['Off', 'This List', 'All Songs'], name: 'Random', icons: ['any', 'any', 'any'] },
    repeat: { at: ['', 'one', 'list'], says: ['None', 'This Song', 'Playlist'], name: 'Repeat', icons: ['repeat0', 'repeat', 'repeatp'] },
  };
  const mode = $derived(MODES[what]), at = $derived(Math.max(0, mode.at.indexOf(what === 'random' ? player.shuffle : player.repeat))), says = $derived(`${mode.name}: ${mode.says[at]}`);
</script>

<Knob class={what} steps={3} {at} on={at > 0} cool={what === 'repeat'} icon={mode.icons[at]} title={says} aria-label={says} aria-pressed={at > 0} {...rest} />
