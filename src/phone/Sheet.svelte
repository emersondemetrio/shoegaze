<script>
  // What comes up from below: everything for one song, its playlists, its grade, its mood, what plays next, and your account.
  import Line from './Line.svelte';
  import Moods from '../lib/Moods.svelte';
  import Looks from '../lib/Looks.svelte';
  import Dot from '../lib/Dot.svelte';
  import { songLook } from '../lib/looks.svelte.js';
  import Dial from '../lib/Dial.svelte';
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
  let box, kind = $state(''), song = $state.raw(null), name = $state(''), order = $state.raw([]);
  // A guest signs up first, and then this opens.
  export function open(what, s) {
    if (what === 'grade' && !need('grade', () => open(what, s))) return;
    if (what === 'mood' && !need('mood', () => open(what, s))) return;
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
</script>

{#snippet it(icon, says, go, set, grade)}<Button plain class={{ set }} aria-pressed={set === undefined ? undefined : !!set} onclick={go}>{#if grade === undefined}<i><Icon name={icon} /></i>{:else}<i class={['knob', { on: grade }]}><Dial steps={10} at={Math.max(0, grade - 1)} on={!!grade} /><b>{#if grade}{grade}{:else}<Icon name={icon} />{/if}</b></i>{/if}{says}</Button>{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog id="sheet" class="pn" bind:this={box} aria-label={song ? song.title : 'Your Account'} onclick={(e) => { if (e.target === box || e.target.closest('a')) shut(); }}>
  <div class="in">
    {#if song && kind !== 'queue' && kind !== 'me'}<Line class="top" {song} name={song.title} small={song.name} />{/if}
    {#if kind === 'song'}
      <div class="grid">
        {@render it(loved(song) ? 'starred' : 'star', 'Favorite', me.who === 'guest' ? then(() => toggleStar(song)) : () => toggleStar(song), !!loved(song))}
        {@render it('addto', 'Playlist', me.who === 'guest' ? then(() => open('add', song)) : () => open('add', song))}
        {@render it('rank', 'Grade', me.who === 'guest' ? then(() => open('grade', song)) : () => open('grade', song), !!gradeShown(song), gradeShown(song) || 0)}
        {@render it('mood', 'Mood', me.who === 'guest' ? then(() => open('mood', song)) : () => open('mood', song))}
        <Button plain onclick={() => open('colors', song)}><i><Dot of={songLook(song)} /></i>Colors</Button>
        {@render it('rabbit', 'Similar', then(() => similar(song)), player.similar && player.song === song)}
        {@render it('people', 'Band', then(() => { go(bandLink(song)); }))}
        {@render it('info', 'Details', then(() => { go(songLink(song)); }))}
        {@render it('share', 'Share', then(() => share()))}
        {#if song === player.song && !player.kept && player.time > 5}{@render it('clock', `Share at ${clock(player.time)}`, then(() => share(Math.floor(player.time))))}{/if}
        {@render it(renegade(song) ? 'noped' : 'nope', 'Dislike', then(() => nope(song)), !!renegade(song))}
        {#if remove}{@render it('close', 'Not Shoegaze', () => open('gone', song))}{/if}
      </div>
    {:else if kind === 'add'}
      <form class="new" onsubmit={make}><input bind:value={name} placeholder="New playlist" aria-label="Name of a New Playlist" maxlength="100" enterkeyhint="done" autocomplete="off" /><Round fill type="submit" icon="plus" aria-label="Create It" /></form>
      {#each lists as p (p.n)}{@const inside = holds(p, song)}<Line paint={'list ' + (p.was || p.n)} name={p.name} small={songs(p.songs.length)} tick={inside} onclick={() => toggle(p)} />{/each}
    {:else if kind === 'gone'}
      <!-- It takes the song from everybody, so it asks first. -->
      <h3>Not Shoegaze?</h3>
      <p>It leaves the site and every playlist, for everybody.</p>
      <div class="sure"><Button onclick={shut}>Keep It</Button><Button class="yes" onclick={then(() => remove(song))}>Remove It</Button></div>
    {:else if kind === 'grade'}
      <Grader {song} done={shut} />
    {:else if kind === 'mood'}
      <Moods big {song} />
    {:else if kind === 'colors'}
      <Looks big {song} songs={all} />
    {:else if kind === 'queue'}
      <h3>What Comes Next</h3>
      {#if player.shuffle}<p>{player.shuffle === 'all' ? 'Random, from all songs.' : `Random, from ${player.list?.name ?? 'all songs'}.`}</p>{#if !phone.on}<Button plain class="ask" role="switch" aria-checked={player.dice} onclick={() => flip('dice')}><i class={['tick', { set: player.dice }]}>{#if player.dice}<Icon name="check" />{/if}</i>Random Ignores Grades</Button>{/if}{/if}
      {#each next as s, i (i)}<Row slim song={s} {player} play={(x) => { playNext(x); shut(); }} rate={(x, what = 'song') => open(what, x)} />{/each}
    {:else if kind === 'me'}
      <Line class="top" name={account.email} small={account.late ? 'Some changes are not saved yet.' : account.admin ? 'Admin' : 'Your stars and playlists are saved.'}>{#snippet face()}<span class="who"><Avatar /></span>{/snippet}</Line>
      <div class="grid three">
        {@render it('clock', 'History', then(() => { go('history'); }))}
        {@render it('person', 'Account', then(() => { go('account'); }))}
        {@render it('close', 'Sign Out', then(signOut))}
      </div>
    {/if}
  </div>
</dialog>
