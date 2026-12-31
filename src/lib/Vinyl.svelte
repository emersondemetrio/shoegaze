<script module>
  // How each record is pressed. The name is cut in two, because the hole goes through the middle of the label.
  const PRESSED = { any: ['ANY', 'SONG'], hazy: ['HA', 'ZY'], colorful: ['COLO', 'RFUL'], dark: ['DA', 'RK'], melancholic: ['MELAN', 'CHOLIC'], yolo: ['YO', 'LO'] };
</script>
<script>
  // A mood as a record, made from its own sky: <Vinyl of="hazy" live={it plays} onclick={...} />. It turns while it plays, the label stays straight.
  import Play from './Play.svelte';
  import Pressed from './Pressed.svelte';
  let { of, live = false, ...rest } = $props();
</script>

<Play class={['vin', { live }]} data-of={of} {live} of={of === 'any' ? 'any song' : of} {...rest}>
  {#snippet children()}
    <span class="press">
      <Pressed {of} />
      <span class="label"><b>{PRESSED[of][0]}</b><b>{PRESSED[of][1]}</b></span>
    </span>
  {/snippet}
</Play>
