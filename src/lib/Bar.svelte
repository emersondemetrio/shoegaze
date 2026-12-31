<script>
  // The player of a computer. One bar at the bottom of every page, always about the song that was started.
  // The song's name opens the song, the band's name opens the band, the cover plays. The phone has its own (src/phone/Foot.svelte).
  import Cover from './Cover.svelte';
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  import Icon from './Icon.svelte';
  import Play from './Play.svelte';
  import Act from './Act.svelte';
  import { cover } from './covers.js';
  import { bandLink, songLink } from './catalog.js';
  let { song, player, turn, play, flip, random, rate, yolo, nope, sent, undo, open, leave } = $props(); // open: this is the records page
  const going = $derived(player.going);
  const says = $derived({ '': 'off', list: 'this playlist', all: 'all playlists' }[player.shuffle]);
  let held = $state(null); // the spot under your finger while you drag
  const at = $derived(held ?? player.time);
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
</script>

<div id="bar" role="region" aria-label="Player">
  {#if sent}<p id="note" class="sent" role="status">{sent.text || `${sent.song.title} ${sent.said}`}<Button onclick={undo}>undo</Button></p>{:else if player.note}<p id="note" role="status">{player.note}</p>{/if}
  <div class="what">
    <Play class="slot" live={going} of={song.title} onclick={play}>{#snippet children()}<Cover of={song.artist} size={96} />{/snippet}</Play>
    <div id="names"><a class="t" href={songLink(song)}>{song.title}</a><a class="b" href={bandLink(song)}>{song.name}</a></div>
    <Act what="star" {song} of={song.title} />
    <Act what="add" {song} {rate} />
    <Act what="nope" {song} onclick={nope} />
  </div>
  <div class="how">
    <Round class="random" on={!!player.shuffle} dot={player.shuffle !== 'all'} title="random: {says}" aria-label="Random: {says}" aria-pressed={!!player.shuffle} onclick={random}><Icon name="any" />{#if player.shuffle === 'all'}<b>all</b>{/if}</Round>
    <Round class="skip" icon="prev" id="prev" aria-label="Previous song" title="previous" onclick={() => turn(-1)} />
    <Play id="play" class={{ going }} waiting={player.status === 'loading'} live={going} onclick={play} />
    <Round class="skip" icon="next" id="next" aria-label="Next song" title="next" onclick={() => turn(1)} />
    <Round icon="repeat" on={!!(player.repeat)} dot id="repeat" aria-label="Repeat this song" title="repeat this song" aria-pressed={player.repeat} onclick={() => flip('repeat')} />
  </div>
  <div class="when">
    <span>{clock(at)}</span>
    <input type="range" aria-label="Place in the song" aria-valuetext={clock(at)} min="0" max={player.length || 1} step="1" value={at} disabled={!player.length}
      style:--at="{player.length ? at / player.length * 100 : 0}%" oninput={(e) => { held = Number(e.target.value); }} onchange={(e) => { player.seek(Number(e.target.value)); held = null; }} />
    <span>{player.length ? clock(player.length) : '-:--'}</span>
  </div>
  <div class="then">
    <Act what="grade" {song} {rate} />
    <Act what="mood" {song} {rate} />
    <Act what="similar" on={player.similar} onclick={() => flip('similar')} />
    <Act what="queue" {song} {rate} />
    <a class="btn" id="records-open" href="records" title={open ? 'close the records' : 'the records'} aria-current={open ? 'page' : undefined} onclick={(e) => { if (open) { e.preventDefault(); e.stopPropagation(); leave(); } }}>records</a>
    <Button class="yolo" title="a random moment of a random compilation" aria-label="YOLO: a random moment of a random compilation" onclick={yolo}>YOLO</Button>
  </div>
</div>
