<script>
  // What comes up from below: everything for one song, its playlists, its grade, its mood, what plays next, and your account.
  import Line from './Line.svelte';
  import Modal from '../lib/Modal.svelte';
  import Act from '../lib/Act.svelte';
  import Moods from '../lib/Moods.svelte';
  import Looks from '../lib/Looks.svelte';
  import Dot from '../lib/Dot.svelte';
  import { songLook } from '../lib/looks.svelte.js';
  import Grader from '../lib/Grader.svelte';
  import Button from '../lib/Button.svelte';
  import Round from '../lib/Round.svelte';
  import Icon from '../lib/Icon.svelte';
  import { loved, toggleStar, gradeShown, renegade } from '../lib/marks.svelte.js';
  import { openLists, makeList, putIn, takeFrom, holds, wantList } from '../lib/lists.svelte.js';
  import { need } from '../lib/join.svelte.js';
  import { me } from '../lib/wall.svelte.js';
  import { account, signOut } from '../lib/account.svelte.js';
  import { bandLink, songLink } from '../lib/catalog.js';
  import Row from '../lib/Row.svelte';
  import { go, linkTo } from '../lib/road.js';
  import Avatar from '../lib/Avatar.svelte';
  import { phone } from '../lib/phone.svelte.js';
  let { all = [], flip, player, similar, nope, remove, playNext } = $props();
  let box = $state(), kind = $state(''), song = $state.raw(null), name = $state(''), order = $state.raw([]);
  // A guest signs up first, and then this opens.
  export function open(what, s) {
    if (what === 'grade' && !need('grade', () => open(what, s))) return;
    if (what === 'mood' && !need('mood', () => open(what, s))) return;
    if (what === 'colors' && !need('colors', () => open(what, s))) return;
    if (what === 'add' && !wantList(() => open(what, s))) return;
    kind = what; song = s; name = '';
    if (what === 'add') { const some = openLists(); order = [...some.filter((p) => p.made), ...some.filter((p) => !p.made)]; }
    if (!box.open) box.showModal();
    box.scrollTop = 0;
  }
  const shut = () => box.close();
  // Closed first, so a question to sign up is not under it.
  const then = (what) => () => { shut(); what(); };
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const songs = (n) => `${n} ${n === 1 ? 'song' : 'songs'}`;
  const lists = $derived(kind === 'add' ? order.filter((p) => !p.gone) : []);
  const next = $derived.by(() => {
    if (kind !== 'queue' || player.shuffle || !player.song) return [];
    const q = player.queue, i = player.place;
    return q.slice(i + 1).filter((s) => player.flows(s)).slice(0, 25);
  });
  function make(e) { e.preventDefault(); if (!name.trim()) return; const p = makeList(name, [song]); player.say(`Added to ${p.name}.`); shut(); }
  function toggle(p) { if (holds(p, song)) takeFrom(p, song); else putIn(p, song); }
  // `at`: the second it opens at.
  async function share(at) {
    const url = linkTo(songLink(song)) + (at ? `?t=${at}` : '');
    if (navigator.share) { try { await navigator.share({ title: `${song.title}, ${song.name}`, url }); } catch { /* closed */ } return; }
    try { await navigator.clipboard.writeText(url); player.say('Link copied.'); } catch { /* not allowed */ }
  }
  const NAMES = { add: 'Playlists', grade: 'Grade', mood: 'Mood', colors: 'Colors', gone: 'Not Shoegaze?', queue: 'What Comes Next', me: 'Account' };
  const head = $derived(kind === 'song' ? [song.title, song.name] : [NAMES[kind], kind === 'queue' ? (player.shuffle ? player.shuffle === 'all' ? 'Random, from all songs.' : `Random, from ${player.list?.name ?? 'all songs'}.` : player.list?.name)
    : kind === 'me' ? account.email : kind === 'gone' ? `${song.title} leaves the site and every playlist, for everybody.` : song && `${song.title}, ${song.name}`]);
</script>

{#snippet line(icon, says, go, set, danger)}<Button plain {danger} class={['way', { set }]} onclick={go}><Icon name={icon} /><span>{says}</span></Button>{/snippet}

<Modal id="sheet" class={["pn", { tall: kind === 'add' || next.length > 4 }]} bind:box title={head[0]} sub={head[1]} song={kind === 'me' || kind === 'queue' ? undefined : song} look={kind === 'colors' ? songLook(song) : undefined} onclick={(e) => { if (e.target.closest('a')) shut(); }}>
  {#snippet face()}{#if kind === 'me'}<span class="you"><Avatar /></span>{/if}{/snippet}
  {#if kind === 'song'}
    {@const first = (what) => me.who === 'guest' ? then(() => open(what, song)) : () => open(what, song)}
    <!-- What you say about it, as icons. Where you can go, as lines. -->
    <div class="acts">
      <Act what="star" {song} onclick={me.who === 'guest' ? then(() => toggleStar(song)) : () => toggleStar(song)} />
      <Act what="add" {song} onclick={first('add')} />
      <Act what="grade" {song} onclick={first('grade')} />
      <Act what="mood" {song} onclick={first('mood')} />
      <Round aria-label="Colors" title="Colors" onclick={first('colors')}><Dot of={songLook(song)} /></Round>
    </div>
    <div class="ways">
      {@render line('rabbit', 'Similar Songs', then(() => similar(song)), player.similar && player.song === song)}
      {@render line('people', 'Band', then(() => { go(bandLink(song)); }))}
      {@render line('info', 'Song Page', then(() => { go(songLink(song)); }))}
      {@render line('share', 'Share', then(() => share()))}
      {#if song === player.song && !player.kept && player.time > 5}{@render line('clock', `Share at ${clock(player.time)}`, then(() => share(Math.floor(player.time))))}{/if}
      {@render line(renegade(song) ? 'noped' : 'nope', 'Dislike', then(() => nope(song)), !!renegade(song))}
      {#if remove}{@render line('close', 'Not Shoegaze', () => open('gone', song), false, true)}{/if}
    </div>
  {:else if kind === 'add'}
    <form class="new" onsubmit={make}><input bind:value={name} placeholder="New playlist" aria-label="Name of a New Playlist" maxlength="100" enterkeyhint="done" autocomplete="off" /><Round fill={!!name.trim()} type="submit" icon="plus" aria-label="Create It" /></form>
    {#each lists as p (p.n)}{@const inside = holds(p, song)}<Line paint={'list ' + (p.was || p.n)} name={p.name} small={songs(p.songs.length)} tick={inside} onclick={() => toggle(p)} />{/each}
  {:else if kind === 'gone'}
    <!-- It takes the song from everybody, so it asks first. -->
    <div class="sure"><Button onclick={then(() => remove(song))}>Remove It</Button><Button class="yes" onclick={shut}>Keep It</Button></div>
  {:else if kind === 'grade'}
    <Grader {song} />
  {:else if kind === 'mood'}
    <Moods big {song} />
  {:else if kind === 'colors'}
    <Looks big {song} songs={all} />
  {:else if kind === 'queue'}
    {#if player.shuffle && !phone.on}<Button plain class="ask" role="switch" aria-checked={player.dice} onclick={() => flip('dice')}><i class={['tick', { set: player.dice }]}>{#if player.dice}<Icon name="check" />{/if}</i>Random Ignores Grades</Button>{/if}
    {#each next as s, i (i)}<Row slim song={s} {player} play={(x) => { playNext(x); shut(); }} rate={(x, what = 'song') => open(what, x)} />{/each}
  {:else if kind === 'me'}
    {#if account.late}<p class="tell">Some changes are not saved yet.</p>{/if}
    <div class="ways one">
      {@render line('clock', 'History', then(() => { go('history'); }))}
      {@render line('person', 'Account', then(() => { go('account'); }))}
      {@render line('close', 'Sign Out', then(signOut))}
    </div>
  {/if}
</Modal>
