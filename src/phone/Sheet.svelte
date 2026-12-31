<script>
  // What comes up from below: everything for one song, its playlists, its grade, its mood, what plays next, and your account.
  import Icon from '../lib/Icon.svelte';
  import { cover } from '../lib/covers.js';
  import { loved, toggleStar, gradeOf, setGrade, MOODS, moodsOf, toggleMood, renegade } from '../lib/marks.svelte.js';
  import { openLists, makeList, putIn, takeFrom, holds, wantList } from '../lib/lists.svelte.js';
  import { need } from '../lib/join.svelte.js';
  import { me } from '../lib/wall.svelte.js';
  import { account, signOut } from '../lib/account.svelte.js';
  import { bandLink, songLink } from '../lib/catalog.js';
  import Row from '../lib/Row.svelte';
  import { go, linkTo } from '../lib/road.js';
  import Avatar from '../lib/Avatar.svelte';
  import { phone } from '../lib/phone.svelte.js';
  let { flip, player, similar, nope, remove, playNext } = $props();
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
  function make(e) { e.preventDefault(); if (!name.trim()) return; const p = makeList(name, [song]); player.say(`added to ${p.name}`); shut(); }
  function toggle(p) { if (holds(p, song)) takeFrom(p, song); else putIn(p, song); }
  // `at`: the second it opens at.
  async function share(at) {
    const url = linkTo(songLink(song)) + (at ? `?t=${at}` : '');
    if (navigator.share) { try { await navigator.share({ title: `${song.title}, ${song.name}`, url }); } catch { /* closed */ } return; }
    try { await navigator.clipboard.writeText(url); player.say('link copied'); } catch { /* not allowed */ }
  }
</script>

{#snippet it(icon, says, go, set, text)}<button class={{ set }} aria-pressed={set === undefined ? undefined : !!set} onclick={go}><i>{#if text}{text}{:else}<Icon name={icon} />{/if}</i>{says}</button>{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog id="sheet" class="pn" bind:this={box} aria-label={song ? song.title : 'Your account'} onclick={(e) => { if (e.target === box || e.target.closest('a')) shut(); }}>
  <div class="in">
    {#if song && kind !== 'queue' && kind !== 'me'}<div class="prow top"><div class="main"><span class="c"><canvas width="60" height="60" {@attach cover(song.artist)}></canvas></span><span class="n"><b>{song.title}</b><small>{song.name}</small></span></div></div>{/if}
    {#if kind === 'song'}
      <div class="grid">
        {@render it(loved(song) ? 'starred' : 'star', 'favorite', me.who === 'guest' ? then(() => toggleStar(song)) : () => toggleStar(song), !!loved(song))}
        {@render it('addto', 'playlist', me.who === 'guest' ? then(() => open('add', song)) : () => open('add', song))}
        {@render it('rank', 'grade', me.who === 'guest' ? then(() => open('grade', song)) : () => open('grade', song), !!gradeOf(song), gradeOf(song) || '')}
        {@render it('mood', 'mood', me.who === 'guest' ? then(() => open('mood', song)) : () => open('mood', song))}
        {@render it('rabbit', 'similar', then(() => similar(song)), player.similar && player.song === song)}
        {@render it('people', 'band', then(() => { go(bandLink(song)); }))}
        {@render it('info', 'details', then(() => { go(songLink(song)); }))}
        {@render it('share', 'share', then(() => share()))}
        {#if song === player.song && !player.kept && player.time > 5}{@render it('clock', `share at ${clock(player.time)}`, then(() => share(Math.floor(player.time))))}{/if}
        {@render it(renegade(song) ? 'noped' : 'nope', 'thumbs down', then(() => nope(song)), !!renegade(song))}
        {#if remove}{@render it('close', 'not shoegaze', then(() => remove(song)))}{/if}
      </div>
    {:else if kind === 'add'}
      <form class="new" onsubmit={make}><input bind:value={name} placeholder="new playlist" aria-label="Name of a new playlist" maxlength="100" enterkeyhint="done" autocomplete="off" /><button class="go" aria-label="Create it"><Icon name="plus" /></button></form>
      {#each lists as p (p.n)}{@const inside = holds(p, song)}<div class="prow"><button class="main" aria-pressed={inside} onclick={() => toggle(p)}><span class="c"><canvas width="60" height="60" {@attach cover('list ' + (p.was || p.n))}></canvas></span><span class="n"><b>{p.name}</b><small>{songs(p.songs.length)}</small></span><i class={['tick', { set: inside }]}>{#if inside}<Icon name="check" />{/if}</i></button></div>{/each}
    {:else if kind === 'grade'}
      <div class="ten">{#each { length: 10 }, i}<button class={{ set: gradeOf(song) === i + 1 }} aria-pressed={gradeOf(song) === i + 1} onclick={() => { setGrade(song, gradeOf(song) === i + 1 ? 0 : i + 1); shut(); }}>{i + 1}</button>{/each}</div>
    {:else if kind === 'mood'}
      <div class="grid feel">{#each MOODS as m (m)}{@const on = moodsOf(song).includes(m)}<button class={{ set: on }} aria-pressed={on} onclick={() => toggleMood(song, m)}><i class={m}>{#if on}<Icon name="check" />{/if}</i>{m}</button>{/each}</div>
    {:else if kind === 'queue'}
      <h3>next</h3>
      {#if player.shuffle}<p>{player.shuffle === 'all' ? 'random, from all songs' : `random, from ${player.list?.name ?? 'all songs'}`}</p>{#if !phone.on}<button class="ask" role="switch" aria-checked={player.dice} onclick={() => flip('dice')}><i class={['tick', { set: player.dice }]}>{#if player.dice}<Icon name="check" />{/if}</i>random ignores grades</button>{/if}{/if}
      {#each next as s, i (i)}<Row slim song={s} {player} play={(x) => { playNext(x); shut(); }} rate={(x, what = 'song') => open(what, x)} />{/each}
    {:else if kind === 'me'}
      <div class="prow top"><div class="main"><span class="who"><Avatar /></span><span class="n"><b>{account.email}</b><small>{account.late ? 'some changes are not saved yet' : account.admin ? 'admin' : 'your stars and playlists are saved'}</small></span></div></div>
      <div class="grid three">
        {@render it('clock', 'history', then(() => { go('history'); }))}
        {@render it('person', 'account', then(() => { go('account'); }))}
        {@render it('close', 'sign out', then(signOut))}
      </div>
    {/if}
  </div>
</dialog>
