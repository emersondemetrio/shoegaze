<script>
  // The round button on top. A click goes to the next colors, in a loop. Click and hold (or right click) shows them all.
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  import Dot from './Dot.svelte';
  import { title } from './words.js';
  import { colors, called, nextColors, wearColors, wearAuto, PALETTES } from './colors.svelte.js';
  let { say } = $props();
  let open = $state(false), box, timer, held = false;
  const down = (e) => { held = false; if (e.button) return; clearTimeout(timer); timer = setTimeout(() => { held = true; open = true; }, 400); };
  const up = () => clearTimeout(timer);
  // The click that ends the hold changes nothing.
  function click() { up(); if (held) { held = false; return; } if (open) { open = false; return; } say(nextColors()); }
  const all = (e) => { e.preventDefault(); up(); held = e.pointerType === 'touch'; open = true; };
  // On top of everything, also of the video. It hangs under the button, so scrolling closes it.
  const show = (list) => { const r = box.getBoundingClientRect(); list.style.setProperty('--top', `${r.bottom + 4}px`); list.style.setProperty('--right', `${document.documentElement.clientWidth - r.right}px`); list.showPopover(); };
  const outside = (e) => { if (open && !box.contains(e.target)) open = false; };
  const key = (e) => { if (open && e.key === 'Escape') { e.stopPropagation(); open = false; } };
</script>

<svelte:window onpointerdowncapture={outside} onkeydowncapture={key} onscroll={() => { open = false; }} onblur={() => { open = false; }} />
<div id="colors" bind:this={box}>
  <Round aria-label="Change the Colors" title="Colors: {colors.auto ? 'Auto, ' : ''}{called(colors.name)}. Hold to see all." aria-expanded={open} onpointerdown={down} onpointerup={up} onpointerleave={up} onpointercancel={up} onclick={click} oncontextmenu={all}><i></i></Round>
  {#if open}
    <div class="all" popover="manual" {@attach show} role="group" aria-label="Colors">
      <Button plain class="auto" aria-pressed={colors.auto} onclick={wearAuto}><Dot of="auto" /><span>Auto</span><small>{colors.auto ? called(colors.name) : 'The Colors of the Song'}</small></Button>
      {#each PALETTES as p (p.name)}<Button plain class={{ worn: colors.auto && p.name === colors.name }} aria-pressed={!colors.auto && p.name === colors.name} onclick={() => wearColors(p.name)}><Dot of={p.name} /><span>{title(p.name)}</span></Button>{/each}
    </div>
  {/if}
</div>
