<script module>
  let count = 0;
  // The ribbed edge, as one line around the center.
  const edge = (teeth, deep) => Array.from({ length: teeth * 6 }, (_, i) => { const a = i / (teeth * 6) * Math.PI * 2, r = 21 + Math.cos(a * teeth) * deep; return `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`; }).join('') + 'Z';
  const FINE = edge(26, 0.55), WAVY = edge(9, 1.25);
</script>
<script>
  // The picture of a knob, for Knob.svelte and Grader.svelte. steps: how many positions. at: which one, from 0. on: its color is out when it is off.
  // cool: the other side of the look, with a wavy edge, so two knobs next to each other are not the same.
  let { steps = 3, at = 0, on = false, cool = false } = $props();
  const id = `dial-${count++}`;
  const from = $derived(steps > 3 ? 135 : 212.4), wide = $derived(steps > 3 ? 270 : 115.2);
  const turned = (i) => from + wide * i / (steps - 1);
</script>

<svg class={['dial', { on, cool }]} viewBox="-31 -31 62 62" aria-hidden="true">
  <linearGradient id="{id}-a" x1="0" y1="0" x2="0" y2="1"><stop class="d1" /><stop class="d2" offset="1" /></linearGradient>
  <linearGradient id="{id}-b" x1=".15" y1="0" x2=".8" y2="1"><stop class="k1" /><stop class="k2" offset=".5" /><stop class="k3" offset="1" /></linearGradient>
  {#each { length: steps }, i}<line class={{ lit: on && i <= at }} x1="25.4" x2="30" transform="rotate({turned(i)})" />{/each}
  <path d={cool ? WAVY : FINE} fill="url(#{id}-a)" />
  <circle class="cap" r="17.4" /><circle class="lit" r="17.4" fill="url(#{id}-b)" />
  <g style:transform="rotate({turned(at)}deg)"><line class="hand" x1="14" x2="19.4" /></g>
</svg>
