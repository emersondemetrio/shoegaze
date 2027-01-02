<script>
  // The player of a computer. One bar at the bottom of every page, always about the song that was started.
  // The song's name opens the song, the band's name opens the band, the cover plays. Next to the band is the playlist it comes from. The phone has its own (src/phone/Foot.svelte).
  import Cover from './Cover.svelte';
  import Note from './Note.svelte';
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  import Mode from './Mode.svelte';
  import Seek from './Seek.svelte';
  import Play from './Play.svelte';
  import Act from './Act.svelte';
  import Away from './Away.svelte';
  import { cover } from './covers.js';
  import { listName } from './words.js';
  import { bandLink, songLink } from './catalog.js';
  let { song, from, player, turn, play, flip, random, repeat, rate, yolo, nope, sent, undo, open, leave } = $props(); // from: the playlist, or null for all songs. open: this is the records page
  const going = $derived(player.going);
  let held = $state(null); // the spot under your finger while you drag
  const at = $derived(held ?? player.time);
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
</script>

<div id="bar" role="region" aria-label="Player">
  <Note {sent} {undo} text={player.note} />
  <div class="what">
    <Play class="slot" live={going} of={song.title} onclick={play}>{#snippet children()}<Cover {song} size={96} />{/snippet}</Play>
    <div id="names"><a class="t" href={songLink(song)}>{song.title}</a><span class="by"><a class="b" href={bandLink(song)}>{song.name}</a>{#if from?.n !== bandLink(song) && !player.away}<a class="b of" href={from ? from.n : 'all'} title="Playing from {listName(from)}">{listName(from)}</a>{/if}</span><Away {player} says /></div>
    <Act what="star" {song} of={song.title} />
    <Act what="add" {song} {rate} />
    <Act what="nope" {song} onclick={nope} />
  </div>
  <div class="how">
    <Mode what="random" {player} onclick={random} />
    <Round class="skip" icon="prev" id="prev" aria-label="Previous Song" title="Previous Song" onclick={() => turn(-1)} />
    <Play id="play" class={{ going }} waiting={player.status === 'loading'} live={going} onclick={play} />
    <Round class="skip" icon="next" id="next" aria-label="Next Song" title="Next Song" onclick={() => turn(1)} />
    <Mode what="repeat" {player} onclick={repeat} />
  </div>
  <div class="when">
    <span>{clock(at)}</span>
    <Seek {player} bind:held />
    <span>{player.length ? clock(player.length) : '-:--'}</span>
  </div>
  <div class="then">
    <Away {player} />
    <Act what="grade" {song} {rate} />
    <Act what="mood" {song} {rate} />
    <Act what="similar" on={player.similar} onclick={() => flip('similar')} />
    <Act what="queue" {song} {rate} />
    <Round lamp="page" on={open} icon="disc" id="records-open" href="records" title={open ? 'Close the Records' : 'Records'} aria-label={open ? 'Close the Records' : 'Records'} aria-current={open ? 'page' : undefined} onclick={(e) => { if (open) { e.preventDefault(); e.stopPropagation(); leave(); } }} />
    <Round class="yolo" icon="guitar" title="YOLO: A Random Moment of a Random Compilation" aria-label="YOLO: a random moment of a random compilation" onclick={yolo} />
  </div>
</div>
