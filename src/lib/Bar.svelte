<script>
  // The player. One bar at the bottom of every page, always about the song that was started.
  // On a phone it is small, and it fills the lower half of the records page.
  // The song's name opens the song, the band's name opens the band, the cover plays.
  import Icon from './Icon.svelte';
  import Marks from './Marks.svelte';
  import { renegade } from './marks.svelte.js';
  import { paint } from './skies.js';
  import { bandLink, songLink } from './catalog.js';
  let { song, player, big, open, started, turn, play, flip, rate, yolo, again, nope, sent, undo, leave, grow } = $props(); // open: this is the records page. big: and what plays is in front
  const going = $derived(player.going);
  let held = $state(null); // the spot under your finger while you drag
  const at = $derived(held ?? player.time);
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const cover = (node) => { paint(node, song.artist); };
  const small = matchMedia('(max-width: 600px)');
  // On a phone, the free space of the small bar opens the big one.
  const tap = (e) => { if (small.matches && !big && !e.target.closest('a,button,input')) grow(); };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<div id="bar" class={{ mini: !big, started }} role="region" aria-label="Player" onclick={tap}>
  {#if sent}<p id="note" class="sent" role="status">{sent.song.title} went renegade<button onclick={undo}>undo</button></p>{:else if player.note}<p id="note" role="status">{player.note}</p>{/if}
  <div class="what">
    <button class="slot" aria-label="{going ? 'Pause' : 'Play'} {song.title}" onclick={play}><canvas width="96" height="96" {@attach cover}></canvas></button>
    <div id="names"><a class="t" href={songLink(song)}>{song.title}</a><a class="b" href={bandLink(song)}>{song.name}</a></div>
    <Marks {song} {rate} />
    <button class="nope" title={renegade(song) ? 'forgive it' : 'less of this: next song, please'} aria-label="{renegade(song) ? 'Forgive' : 'Less of this'}: {song.name}, {song.title}" aria-pressed={!!renegade(song)} onclick={nope}><Icon name={renegade(song) ? 'noped' : 'nope'} /></button>
  </div>
  <div class="how">
    {#if player.shuffle}<button class="side" id="dice" aria-label="True random: ignore my grades" title={player.dice ? 'true random: every song has the same chance' : 'random likes your high grades. Press for true random'} aria-pressed={player.dice} onclick={() => flip('dice')}><Icon name="dice" /></button>{/if}
    <button class="side" id="any" aria-label="Random" title="random: the next song comes from any playlist" aria-pressed={player.shuffle} onclick={() => flip('shuffle')}><Icon name="any" /></button>
    <button class="skip" id="prev" aria-label="Previous song" title="previous" onclick={() => turn(-1)}><Icon name="prev" /></button>
    <button id="play" class={{ going, waiting: player.status === 'loading' }} aria-label={going ? 'Pause' : 'Play'} onclick={play}><Icon name={going ? 'pause' : 'go'} /></button>
    <button class="skip" id="next" aria-label="Next song" title="next" onclick={() => turn(1)}><Icon name="next" /></button>
    <button class="side" id="repeat" aria-label="Repeat this song" title="repeat this song" aria-pressed={player.repeat} onclick={() => flip('repeat')}><Icon name="repeat" /></button>
    <button class={['side', { set: player.similar || player.repeat }]} id="more-open" aria-haspopup="dialog" aria-label={player.similar ? 'More. Playing similar songs' : player.repeat ? 'More. Repeating this song' : 'More for this song'} onclick={() => rate(song, true)}><Icon name={player.similar ? 'rabbit' : player.repeat ? 'repeat' : 'more'} /></button>
    <button id="grow" aria-label="Open the player" title="open the player" onclick={grow}><Icon name="down" /></button>
  </div>
  <div class="when">
    <span>{clock(at)}</span>
    <input type="range" aria-label="Place in the song" aria-valuetext={clock(at)} min="0" max={player.length || 1} step="1" value={at} disabled={!player.length}
      style:--at="{player.length ? at / player.length * 100 : 0}%" oninput={(e) => { held = Number(e.target.value); }} onchange={(e) => { player.seek(Number(e.target.value)); held = null; }} />
    <span>{player.length ? clock(player.length) : '-:--'}</span>
  </div>
  <div class="then">
    <button class="similar" role="switch" aria-checked={player.similar} aria-label="Play similar" title="follow the rabbit: the next songs sound like this one" onclick={() => flip('similar')}><Icon name="rabbit" /></button>
    <a class="btn" id="records-open" href="#records" aria-current={open || undefined} onclick={(e) => { if (open) { e.preventDefault(); e.stopPropagation(); leave(); } }}>records</a>
    <button class="yolo" title="a random moment of a random compilation" aria-label="YOLO: a random moment of a random compilation" onclick={yolo}>{again ? 'again!' : 'YOLO'}</button>
  </div>
</div>
