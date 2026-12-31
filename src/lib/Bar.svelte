<script>
  // The player of a computer. One bar at the bottom of every page, always about the song that was started.
  // The song's name opens the song, the band's name opens the band, the cover plays. The phone has its own (src/phone/Foot.svelte).
  import Icon from './Icon.svelte';
  import { loved, gradeOf, moodsOf, renegade, toggleStar } from './marks.svelte.js';
  import { cover } from './covers.js';
  import { bandLink, songLink } from './catalog.js';
  import { me } from './wall.svelte.js';
  let { song, player, turn, play, flip, random, rate, yolo, nope, sent, undo, open, leave } = $props(); // open: this is the records page
  const going = $derived(player.going), felt = $derived(me.who !== 'guest' && moodsOf(song).length > 0);
  const says = $derived({ '': 'off', list: 'this playlist', all: 'all playlists' }[player.shuffle]);
  let held = $state(null); // the spot under your finger while you drag
  const at = $derived(held ?? player.time);
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
</script>

<div id="bar" role="region" aria-label="Player">
  {#if sent}<p id="note" class="sent" role="status">{sent.text || `${sent.song.title} ${sent.said}`}<button onclick={undo}>undo</button></p>{:else if player.note}<p id="note" role="status">{player.note}</p>{/if}
  <div class="what">
    <button class="slot" aria-label="{going ? 'Pause' : 'Play'} {song.title}" onclick={play}><canvas width="96" height="96" {@attach cover(song.artist)}></canvas></button>
    <div id="names"><a class="t" href={songLink(song)}>{song.title}</a><a class="b" href={bandLink(song)}>{song.name}</a></div>
    <button class={['i', 'star', { set: loved(song) }]} title="favorite" aria-label="Favorite: {song.title}" aria-pressed={!!loved(song)} onclick={() => toggleStar(song)}><Icon name={loved(song) ? 'starred' : 'star'} /></button>
    <button class="i add" title="add to playlist" aria-label="Add to playlist" onclick={() => rate(song, 'add')}><Icon name="addto" /></button>
    <button class={['i', 'nope', { set: renegade(song) }]} title={renegade(song) ? 'remove from Renegade Shoegaze' : 'thumbs down'} aria-label={renegade(song) ? 'Remove from Renegade Shoegaze' : 'Thumbs down'} aria-pressed={!!renegade(song)} onclick={nope}><Icon name={renegade(song) ? 'noped' : 'nope'} /></button>
  </div>
  <div class="how">
    <button class={['i', 'random', { set: player.shuffle }]} title="random: {says}" aria-label="Random: {says}" aria-pressed={!!player.shuffle} onclick={random}><Icon name="any" />{#if player.shuffle === 'all'}<b>all</b>{/if}</button>
    <button class="i skip" id="prev" aria-label="Previous song" title="previous" onclick={() => turn(-1)}><Icon name="prev" /></button>
    <button id="play" class={{ going, waiting: player.status === 'loading' }} aria-label={going ? 'Pause' : 'Play'} onclick={play}><Icon name={going ? 'pause' : 'go'} /></button>
    <button class="i skip" id="next" aria-label="Next song" title="next" onclick={() => turn(1)}><Icon name="next" /></button>
    <button class={['i', { set: player.repeat }]} id="repeat" aria-label="Repeat this song" title="repeat this song" aria-pressed={player.repeat} onclick={() => flip('repeat')}><Icon name="repeat" /></button>
  </div>
  <div class="when">
    <span>{clock(at)}</span>
    <input type="range" aria-label="Place in the song" aria-valuetext={clock(at)} min="0" max={player.length || 1} step="1" value={at} disabled={!player.length}
      style:--at="{player.length ? at / player.length * 100 : 0}%" oninput={(e) => { held = Number(e.target.value); }} onchange={(e) => { player.seek(Number(e.target.value)); held = null; }} />
    <span>{player.length ? clock(player.length) : '-:--'}</span>
  </div>
  <div class="then">
    <button class={['i', 'grade', { set: gradeOf(song) }]} title="grade" aria-label={gradeOf(song) ? `Grade ${gradeOf(song)} of 10` : 'Grade'} onclick={() => rate(song, 'grade')}>{#if gradeOf(song)}{gradeOf(song)}{:else}<Icon name="rank" />{/if}</button>
    <button class={['i', 'mood', { set: felt }]} title="mood" aria-label="Mood" onclick={() => rate(song, 'mood')}><Icon name="mood" /></button>
    <button class={['i', 'similar', { set: player.similar }]} role="switch" aria-checked={player.similar} aria-label="Play similar" title="play similar songs" onclick={() => flip('similar')}><Icon name="rabbit" /></button>
    <button class="i queue" title="what comes next" aria-label="What comes next" onclick={() => rate(song, 'queue')}><Icon name="queue" /></button>
    <a class="btn" id="records-open" href="records" title={open ? 'close the records' : 'the records'} aria-current={open ? 'page' : undefined} onclick={(e) => { if (open) { e.preventDefault(); e.stopPropagation(); leave(); } }}>records</a>
    <button class="yolo" title="a random moment of a random compilation" aria-label="YOLO: a random moment of a random compilation" onclick={yolo}>YOLO</button>
  </div>
</div>
