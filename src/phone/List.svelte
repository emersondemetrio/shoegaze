<script module>
  let last = 'A';
</script>
<script>
  // A playlist, a compilation or a band: play, random, and every song. Your own playlists can be changed here.
  import Round from '../lib/Round.svelte';
  import { untrack } from 'svelte';
  import Icon from '../lib/Icon.svelte';
  import Play from '../lib/Play.svelte';
  import Row from '../lib/Row.svelte';
  import { icons } from '../lib/icons.js';
  import { cover } from '../lib/covers.js';
  import { follows, toggleFollow } from '../lib/bands.svelte.js';
  import { rename, reorder, takeFrom } from '../lib/lists.svelte.js';
  import { skyline, longest } from './skyline.js';
  let { list, songs, player, play, playSong, random, rate, aim, empty, back, similar, isSimilar, about, sites, openIt, add, remove, editing = $bindable(false), more } = $props(); // list is null for all songs
  const name = $derived(list ? list.name : 'All songs'), band = $derived(!!list?.artist), own = $derived(!!list?.here);
  const on = $derived(player.list === list && songs.includes(player.song)), live = $derived(on && player.going);
  const letters = $derived(list ? [] : [...new Set(songs.map((s) => s.letter))]);
  let letter = $state(last);
  $effect.pre(() => { if (!list && aim) letter = last = aim.letter; });
  const shown = $derived(list ? songs : songs.filter((s) => s.letter === letter));
  const key = $derived(band ? songs[0]?.by : null);

  /* ---------- changing it ---------- */
  let text = $state(''), order = $state.raw(null), held = $state.raw(null), rows = $state();
  $effect(() => { if (editing) untrack(() => { text = list.name; }); });
  const done = () => { rename(list, text); editing = false; };
  // The song under your finger takes the place it is over. It is saved when you let go.
  function grab(e, s) { e.preventDefault(); held = s; order = [...songs]; e.currentTarget.setPointerCapture(e.pointerId); }
  function drag(e) {
    if (!held) return;
    if (e.clientY < 90) scrollBy(0, -8); else if (e.clientY > innerHeight - 190) scrollBy(0, 8);
    const boxes = [...rows.children].map((x) => x.getBoundingClientRect()), i = boxes.findIndex((b) => e.clientY < b.bottom), to = i < 0 ? order.length - 1 : i, from = order.indexOf(held);
    if (to === from) return;
    const next = [...order]; next.splice(from, 1); next.splice(to, 0, held); order = next;
  }
  function drop() { if (held && order.some((s, i) => s !== songs[i])) reorder(list, order); held = order = null; }
  const nudge = (e, s) => { const by = { ArrowUp: -1, ArrowDown: 1 }[e.key], i = songs.indexOf(s); if (!by || !songs[i + by]) return; e.preventDefault(); const next = [...songs]; next.splice(i, 1); next.splice(i + by, 0, s); reorder(list, next); };
</script>

<div class={['pn', 'plist', { band }]}>
  {#if editing}
    <section class="hero" {@attach skyline}>
      <div class="head"><input class="name" aria-label="Name of the playlist" maxlength="100" enterkeyhint="done" bind:value={text} onkeydown={(e) => { if (e.key === 'Enter') e.target.blur(); }} onblur={() => rename(list, text)} />
        <Round icon="bin" aria-label="Delete this playlist" onclick={remove} /><Round icon="check" on aria-label="Done" onclick={done} /></div>
    </section>
    <div bind:this={rows}>{#each order || songs as s (s.id)}
      <div class={['prow', { held: held === s }]}>
        <Round class="grip" icon="grip" aria-label="Move {s.title}" onpointerdown={(e) => grab(e, s)} onpointermove={drag} onpointerup={drop} onpointercancel={drop} onkeydown={(e) => nudge(e, s)} />
        <div class="main"><span class="c"><canvas width="60" height="60" {@attach cover(s.artist)}></canvas></span><span class="n"><b>{s.title}</b><small>{s.name}</small></span></div>
        <Round icon="close" aria-label="Take out {s.title}" onclick={() => takeFrom(list, s)} />
      </div>{/each}</div>
    <div class="prow"><button class="main" onclick={add}><span class="c plus"><Icon name="plus" /></span><span class="n"><b>add songs</b></span></button></div>
  {:else}
    <section class="hero" {@attach skyline}>
      <Round class="back" icon="back" aria-label="Back" onclick={back} />
      <Play class={['face', { round: band }]} {live} of={name} onclick={play}>{#snippet children()}<canvas width="150" height="150" {@attach cover(band ? songs[0].artist : 'list ' + (list ? list.was || list.n : 'all'))}></canvas>{/snippet}</Play>
      <h2 style:--word={longest(name)} class={{ long: name.length > 14, longer: name.length > 26 }}>{name}</h2>
      <p>{about || (songs.length ? `${songs.length.toLocaleString('en')} ${songs.length === 1 ? 'song' : 'songs'}` : empty || 'no songs yet')}</p>
      {#if sites}<nav class="sites">{#each sites.slice(0, 7) as [site, url, look] (url)}<a class={{ look }} target="_blank" rel="noopener" href={url} aria-label={look ? `Search ${site}` : site}><Icon name={icons[site] ? site : 'site'} /></a>{/each}{#if openIt}<button aria-label="Add a link to {name}" onclick={openIt}><Icon name="plus" /></button>{/if}</nav>{/if}
    </section>
    <div class="act">
      {#if band}<Round icon={follows(key) ? 'starred' : 'star'} on={!!(follows(key))} aria-label="Follow" aria-pressed={!!follows(key)} onclick={() => toggleFollow(key)} />
        <Round icon="rabbit" on={!!(isSimilar)} dot role="switch" aria-checked={isSimilar} aria-label="Play similar" onclick={similar} />{/if}
      {#if own}<Round icon="edit" aria-label="Edit" onclick={() => { editing = true; scrollTo(0, 0); }} /><Round icon="plus" aria-label="Add songs" onclick={add} />{/if}
      <s></s>
      {#if songs.length}<Round icon="any" on={!!(on && player.shuffle === 'list')} dot aria-label="Random" aria-pressed={on && player.shuffle === 'list'} onclick={random} />
        <Play class="go" {live} onclick={play} />{/if}
    </div>
    {#if letters.length}<nav id="letters" aria-label="Letters">{#each letters as l (l)}<button aria-current={l === letter || undefined} aria-label={l === '#' ? 'Other letters' : l} onclick={() => { letter = last = l; }}>{l}</button>{/each}</nav>{/if}
    <div class="rows">{#each shown as s (s.id)}<Row song={s} {player} play={playSong} {rate} own={band} note={list?.note?.(s)} />{/each}</div>
    {#if own && !songs.length}<div class="prow"><button class="main" onclick={add}><span class="c plus"><Icon name="plus" /></span><span class="n"><b>add songs</b></span></button></div>{/if}
    {@render more?.()}
  {/if}
</div>
