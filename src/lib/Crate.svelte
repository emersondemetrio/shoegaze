<script>
  // The row of records. Thousands of places, but only the records near the middle are built.
  // The video is part of this row and sits on the record that plays, so it moves when the row moves.
  // The record you look at comes in front of it.
  import { onMount, tick } from 'svelte';
  import { moodOf } from './marks.svelte.js';
  import Record from './Record.svelte';
  let { songs, player, place, centre = $bindable(), settled, tapped } = $props(); // place: 'row' the video is on its record, 'page' on the song's page, 'bar' in the player, 'full' in the big player of a phone

  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  let crate, frame = 0, timer = 0, held = false, byHand = false, aim = 0;
  let going = false, near = 0; // the page moves the row to `aim`, and how close it came
  let pos = $state(0), step = $state(1);
  const from = $derived(Math.max(0, Math.floor(pos) - 7));
  const to = $derived(Math.min(songs.length - 1, Math.ceil(pos) + 7));
  const depth = (i) => 100 - Math.round(Math.abs(i - pos) * 2);
  const turned = (i) => { const c = Math.max(-1, Math.min(1, i - pos)); return `translateX(${c * 16}%) rotateY(${-c * 48}deg)`; };
  const playingAt = $derived(player.song && !player.kept ? songs.indexOf(player.song) : -1);

  // On a phone the video is as wide as the screen: while it is in front, no record looks out from behind it.
  const away = () => !crate?.querySelector('li')?.offsetWidth; // on the other pages only the video of this row is shown
  const still = $derived(place === 'row' && playingAt >= 0 && Math.abs(pos - playingAt) < 0.05);

  const last = () => songs.length - 1;
  const clamp = (i) => Math.max(0, Math.min(last(), i));
  // Measured across the whole row: a rounded pixel per record adds up over thousands.
  function measure() {
    const li = crate.querySelectorAll('li');
    step = li.length > 1 ? (li[li.length - 1].getBoundingClientRect().left - li[0].getBoundingClientRect().left) / (li.length - 1) : 1;
  }
  function look() { frame = 0; pos = Math.min(Math.max(crate.scrollLeft / step, 0), Math.max(last(), 0)); centre = clamp(Math.round(pos)); }
  export function go(i, jump) {
    if (away()) return;
    aim = clamp(i); byHand = false; going = true; near = Math.abs(crate.scrollLeft / step - aim);
    crate.scrollTo({ left: aim * step, behavior: jump || document.hidden || calm.matches || Math.abs(aim - pos) > 12 ? 'auto' : 'smooth' });
    wait();
  }
  // Call after the songs changed.
  export async function reset(i) { await tick(); if (away()) return; measure(); go(i, true); look(); }

  const wait = (ms = 180) => { clearTimeout(timer); timer = setTimeout(rest, ms); };
  // Over the video, YouTube's frame gets the wheel and the finger, and this page only sees the row move.
  // So any move that the page did not start is yours, and so is one that goes the other way.
  function scrolled() {
    if (away()) return;
    frame ||= requestAnimationFrame(look); wait();
    const off = Math.abs(crate.scrollLeft / step - aim);
    if (going) { near = Math.min(near, off); if (off < 0.03) going = false; else if (off > near + 0.5) { going = false; byHand = true; } }
    else if (off > 0.03) byHand = true;
  }
  function rest() {
    if (held || away()) return;
    const at = crate.scrollLeft / step, i = clamp(Math.round(at));
    // Some phones stop between two records, or stop a scroll that the page started.
    if (!byHand && i !== aim) { go(aim, true); return; }
    if (Math.abs(at - i) > 0.03 && songs.length > 1) { const hand = byHand; go(i); byHand = hand; return; }
    aim = i; look();
    if (byHand) { byHand = false; settled(i); }
  }
  const grab = () => { held = byHand = true; going = false; };
  const drop = () => { held = false; wait(200); };
  const wheel = (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) { byHand = true; going = false; } };
  const holder = (node) => { player.attach(node); };
  onMount(() => {
    let width = crate.clientWidth;
    // Only a real change of size moves the records. A phone's address bar sliding away does not.
    const sized = new ResizeObserver(() => {
      if (away()) return;
      const old = step; measure();
      if (crate.clientWidth === width && Math.abs(step - old) < 0.01) return;
      width = crate.clientWidth; go(aim, true); look();
    });
    sized.observe(crate);
    return () => sized.disconnect();
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<ul id="crate" class={{ still }} bind:this={crate} tabindex="0" aria-label="Records" onscroll={scrolled} ontouchstart={grab} ontouchend={drop} ontouchcancel={drop} onwheel={wheel}>
  {#each songs as song, i (song.id)}
    <li aria-label="{song.name}, {song.title}" class={{ on: i === centre, here: i === playingAt && place === 'row' }} style:z-index={i >= from && i <= to ? depth(i) : null}>
      {#if i >= from && i <= to}
        <div class="turn" style:transform={turned(i)}><Record {song} mood={i === centre ? moodOf(song, player.song === song ? player.list : null) : undefined} front={i === centre && (song !== player.song || player.kept)} onclick={() => tapped(i)} /></div>
      {/if}
    </li>
  {/each}
  <div id="tv" class={[player.where, { away: !player.song || player.kept, floating: place === 'bar', onpage: place === 'page', full: place === 'full' }]} style:--x="{Math.max(playingAt, 0) * step}px" {@attach holder}></div>
</ul>
