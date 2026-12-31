<script>
  // The big player: the song, and everything you can do with it, on one screen.
  // Swipe sideways for another song, down to close. The video itself belongs to YouTube, so swipe around it.
  import Icon from '../lib/Icon.svelte';
  import Play from '../lib/Play.svelte';
  import Act from '../lib/Act.svelte';
  import { cover } from '../lib/covers.js';
  import { bandLink } from '../lib/catalog.js';
  let { song, player, play, turn, random, flip, nope, sheet, close } = $props();
  const rate = (s, what) => sheet(what, s);
  let held = $state(null);
  const at = $derived(held ?? player.time), clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const any = $derived(player.shuffle === 'all');
  // Where the video goes. It lives elsewhere on the page and only moves by CSS.
  // Its place can change without its size changing, so every frame has a look. It only writes when something moved.
  const screen = (node) => {
    let was = '', frame;
    const root = document.documentElement.style;
    const look = () => {
      const b = node.getBoundingClientRect(), now = [b.left, b.top + scrollY, b.width, b.height].join(' ');
      if (now !== was) { was = now; root.setProperty('--fx', b.left + 'px'); root.setProperty('--fy', b.top + scrollY + 'px'); root.setProperty('--fw', b.width + 'px'); root.setProperty('--fh', b.height + 'px'); }
      frame = requestAnimationFrame(look);
    };
    look();
    return () => cancelAnimationFrame(frame);
  };
  let from = null;
  const start = (e) => { from = e.target.closest('input') || e.touches.length > 1 ? null : e.touches[0]; };
  const end = (e) => {
    if (!from) return;
    const t = e.changedTouches[0], x = t.clientX - from.clientX, y = t.clientY - from.clientY; from = null;
    if (Math.abs(x) > 60 && Math.abs(x) > 1.6 * Math.abs(y)) turn(x < 0 ? 1 : -1); else if (y > 90 && y > 1.6 * Math.abs(x)) close();
  };
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="pn full" ontouchstart={start} ontouchend={end}>
  <div class="head"><button class="i" aria-label="Close the player" onclick={close}><Icon name="down" /></button>
    {#if any || !player.list}<a href="all">All songs</a>{:else}<a href={player.list.n}>{player.list.name}</a>{/if}
    <button class="i" aria-label="More for this song" onclick={() => sheet('song', song)}><Icon name="more" /></button></div>
  <div class="stand"><div class="sleeve"><canvas width="220" height="220" {@attach cover(`${song.name} ${song.album || song.title}`)}></canvas>
    <Play class="screen16" live={player.going} {@attach screen} onclick={play}>{#snippet children(icon)}<i class="go"><Icon name={icon} /></i>{/snippet}</Play></div></div>
  <div class="who2"><div><button class="t" onclick={() => sheet('song', song)}>{song.title}</button><a class="b" href={bandLink(song)}>{song.name}</a></div>
    <Act what="add" {song} {rate} />
    <Act what="star" {song} of={song.title} /></div>
  <input type="range" aria-label="Place in the song" aria-valuetext={clock(at)} min="0" max={player.length || 1} step="1" value={at} disabled={!player.length} style:--at="{player.length ? at / player.length * 100 : 0}%"
    oninput={(e) => { held = Number(e.target.value); }} onchange={(e) => { player.seek(Number(e.target.value)); held = null; }} />
  <div class="tm"><span>{clock(at)}</span><span>{player.length ? clock(player.length) : '-:--'}</span></div>
  <div class="ct">
    <button class={['i', { set: player.shuffle }]} aria-label="Random" aria-pressed={!!player.shuffle} onclick={random}><Icon name="any" /></button>
    <button class="i skip" aria-label="Previous song" onclick={() => turn(-1)}><Icon name="prev" /></button>
    <Play class={['go', { waiting: player.status === 'loading' }]} live={player.going} onclick={play} />
    <button class="i skip" aria-label="Next song" onclick={() => turn(1)}><Icon name="next" /></button>
    <button class={['i', { set: player.repeat }]} aria-label="Repeat this song" aria-pressed={player.repeat} onclick={() => { flip('repeat'); player.say(player.repeat ? 'this song repeats' : 'repeat is off'); }}><Icon name="repeat" /></button>
  </div>
  <div class="ac">
    <Act what="nope" {song} onclick={nope} />
    <Act what="grade" {song} {rate} />
    <Act what="mood" {song} {rate} />
    <Act what="similar" on={player.similar} onclick={() => { flip('similar'); player.say(player.similar ? 'now songs that sound close' : 'similar is off'); }} />
    <Act what="queue" {song} {rate} />
  </div>
</div>
