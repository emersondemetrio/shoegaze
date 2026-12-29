<script>
  // The player. One bar, always in the same place, always about the song that was started.
  // On a phone it fills the lower half of the first screen, and `mini` folds it into a small bar.
  // The video sits on its record. When that record is out of sight, the video takes the left end of this bar.
  import Icon from './Icon.svelte';
  import Marks from './Marks.svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { moodsOf, renegade } from './marks.svelte.js';
  import { paint } from './skies.js';
  let { song, player, floating, back, turn, play, flip, rate, feel, yolo, mini, started, swipe, nope, sent, undo } = $props();
  const going = $derived(player.going);
  // On a phone the name and the dots open the rest: grade, mood, play similar, repeat and true random.
  const phone = new MediaQuery('max-width: 600px');
  const opens = $derived(phone.current && !mini);
  let held = $state(null); // the spot under your finger while you drag
  const at = $derived(held ?? player.time);
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const cover = (node) => { paint(node, song.artist); };
</script>

<div id="bar" class={{ mini, started }} role="region" aria-label="Player">
  {#if sent}<p id="note" class="sent" role="status">{sent.song.name} went renegade<button onclick={undo}>undo</button></p>{:else if player.note}<p id="note" role="status">{player.note}</p>{/if}
  <div class="what" {...swipe}>
    <canvas class="slot" width="96" height="96" {@attach cover}></canvas>
    <button id="back" onclick={() => (opens ? rate(song, true) : back())} disabled={!opens && !player.song} title={opens ? 'more for this song' : 'go to this song'}><b>{song.name}</b> <span>{song.title}</span></button>
    <Marks {song} {rate} />
    <button class="nope" title={renegade(song) ? 'forgive it' : 'less of this: next song, please'} aria-label="{renegade(song) ? 'Forgive' : 'Less of this'}: {song.name}, {song.title}" aria-pressed={!!renegade(song)} onclick={nope}><Icon name={renegade(song) ? 'noped' : 'nope'} /></button>
    <button class={['feel', { set: moodsOf(song).length }]} title="mood" aria-label="Mood: {song.name}, {song.title}" onclick={() => feel(song)}><Icon name="mood" /></button>
    {@render similar()}
  </div>
  <div class="how">
    {#if player.shuffle}<button class="side" id="dice" aria-label="True random: ignore my grades" title={player.dice ? 'true random: every song has the same chance' : 'random likes your high grades. Press for true random'} aria-pressed={player.dice} onclick={() => flip('dice')}><Icon name="dice" /></button>{/if}
    <button class="side" id="any" aria-label="Random" title="random: the next song comes from any playlist" aria-pressed={player.shuffle} onclick={() => flip('shuffle')}><Icon name="any" /></button>
    <button class="skip" id="prev" aria-label="Previous song" title="previous" onclick={() => turn(-1)}><Icon name="prev" /></button>
    <button id="play" class={{ going, waiting: player.status === 'loading' }} aria-label={going ? 'Pause' : 'Play'} onclick={play}><Icon name={going ? 'pause' : 'go'} /></button>
    <button class="skip" id="next" aria-label="Next song" title="next" onclick={() => turn(1)}><Icon name="next" /></button>
    <button class="side" id="repeat" aria-label="Repeat this song" title="repeat this song" aria-pressed={player.repeat} onclick={() => flip('repeat')}><Icon name="repeat" /></button>
    <button class={['side', { set: player.similar || player.repeat }]} id="more-open" aria-haspopup="dialog" aria-label={player.similar ? 'More. Playing similar songs' : player.repeat ? 'More. Repeating this song' : 'More for this song'} onclick={() => rate(song, true)}><Icon name={player.similar ? 'rabbit' : player.repeat ? 'repeat' : 'more'} /></button>
    {@render yolo()}
  </div>
  <div class="when">
    <span>{clock(at)}</span>
    <input type="range" aria-label="Place in the song" aria-valuetext={clock(at)} min="0" max={player.length || 1} step="1" value={at} disabled={!player.length}
      style:--at="{player.length ? at / player.length * 100 : 0}%" oninput={(e) => { held = Number(e.target.value); }} onchange={(e) => { player.seek(Number(e.target.value)); held = null; }} />
    <span>{player.length ? clock(player.length) : '-:--'}</span>
  </div>
  <div class="then">{@render yolo()}</div>
</div>

{#snippet similar()}<button class="similar" role="switch" aria-checked={player.similar} title="follow the rabbit: the next songs sound like this one" onclick={() => flip('similar')}><Icon name="rabbit" />play similar</button>{/snippet}
