<script>
  // Where the song is: a line, and a pick on it that points where it goes. held: the spot under your finger while you drag, nothing is played there yet.
  let { player, held = $bindable(null) } = $props();
  const at = $derived(held ?? player.time);
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
</script>

<input class="seek" type="range" aria-label="Place in the Song" aria-valuetext={clock(at)} min="0" max={player.length || 1} step="1" value={at} disabled={!player.length} style:--n={player.length ? Math.min(1, at / player.length) : 0}
  oninput={(e) => { held = Number(e.target.value); }} onchange={(e) => { player.seek(Number(e.target.value)); held = null; }} />
