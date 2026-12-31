<script>
  // The knob of an effect. Its color and its letter show what the effect does, as much as it is turned. The letter turns with it.
  // A knob you turn: drag up or down, or use the arrow keys. <Turn name="Blur" bind:at={0 to 1} />. Two taps put it back where it was (home).
  import Dial from './Dial.svelte';
  let { name, at = $bindable(0), most = 1, home, onhold } = $props();
  let from = null, last = 0, held = $state(false);
  const v = $derived(at / most); // how far it is turned. The letter shows its effect sooner (--e): in the middle it is already clear.
  const set = (v) => { at = Math.max(0, Math.min(most, v)); };
  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); from = { y: e.clientY, x: e.clientX, at }; held = true; const now = performance.now(); if (now - last < 320 && home !== undefined) { set(home); from = null; } last = now; onhold?.(name); };
  const move = (e) => { if (from) set(from.at + (from.y - e.clientY + e.clientX - from.x) / 150 * most); };
  const up = () => { from = null; held = false; onhold?.(''); };
  const key = (e) => { const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); set(at + by * most / 20); } };
</script>

<div class={['turn3', name.toLowerCase(), { held }]} style:--v={v} style:--e={1 - (1 - v) ** 2.7} role="slider" tabindex="0" aria-label={name} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(v * 100)} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onkeydown={key}>
  <span class="knob3"><Dial steps={11} at={v * 10} on={at > 0} /><i><b>{name[0]}</b></i></span><span>{name}</span>
</div>
