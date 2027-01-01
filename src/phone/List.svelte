<script module>
  let last = 'A';
</script>
<script>
  // A playlist, a compilation or a band: play, random, and every song. Your own playlists can be changed here.
  import Line from './Line.svelte';
  import Cover from '../lib/Cover.svelte';
  import Letters from '../lib/Letters.svelte';
  import Round from '../lib/Round.svelte';
  import { untrack } from 'svelte';
  import ListActs from '../lib/ListActs.svelte';
  import Play from '../lib/Play.svelte';
  import Row from '../lib/Row.svelte';
  import { follows, toggleFollow } from '../lib/bands.svelte.js';
  import { rename, reorder, takeFrom } from '../lib/lists.svelte.js';
  import { skyline, longest } from './skyline.js';
  let { list, songs, player, play, playSong, random, rate, aim, empty, similar, isSimilar, about, links, add, remove, editing = $bindable(false), more } = $props(); // list is null for all songs
  const name = $derived(list ? list.name : 'All Songs'), band = $derived(!!list?.artist), own = $derived(!!list?.here);
  const on = $derived(player.isOn(list)), live = $derived(player.plays(list));
  const letters = $derived(list ? [] : [...new Set(songs.map((s) => s.letter))]);
  let letter = $state(last);
  $effect.pre(() => { if (!list && aim) letter = last = aim.letter; });
  const shown = $derived(list ? songs : songs.filter((s) => s.letter === letter));
  const key = $derived(band ? songs[0]?.by : null);

  // Once the big name has gone up, the bar with the play button says where you are.
  let gone = $state(false);
  const passes = (node) => {
    const o = new IntersectionObserver(([e]) => { gone = !e.isIntersecting && e.boundingClientRect.top < 0; });
    o.observe(node);
    return () => { o.disconnect(); gone = false; };
  };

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
      <div class="head"><input class="name" aria-label="Name of the Playlist" maxlength="100" enterkeyhint="done" bind:value={text} onkeydown={(e) => { if (e.key === 'Enter') e.target.blur(); }} onblur={() => rename(list, text)} />
        <Round icon="bin" aria-label="Delete This Playlist" onclick={remove} /><Round icon="check" on aria-label="Done" onclick={done} /></div>
    </section>
    <div bind:this={rows}>{#each order || songs as s (s.id)}
      <div class={['prow', { held: held === s }]}>
        <Round class="grip" icon="grip" aria-label="Move {s.title}" onpointerdown={(e) => grab(e, s)} onpointermove={drag} onpointerup={drop} onpointercancel={drop} onkeydown={(e) => nudge(e, s)} />
        <div class="main"><span class="c"><Cover song={s} /></span><span class="n"><b>{s.title}</b><small>{s.name}</small></span></div>
        <Round icon="close" aria-label="Take Out {s.title}" onclick={() => takeFrom(list, s)} />
      </div>{/each}</div>
    <Line icon="plus" name="Add Songs" onclick={add} />
  {:else}
    <section class="hero" {@attach skyline}>
      <Play class={['face', { round: band }]} {live} of={name} onclick={play}>{#snippet children()}<Cover band={band && songs[0]} of={band ? undefined : 'list ' + (list ? list.was || list.n : 'all')} size={150} />{/snippet}</Play>
      <h2 style:--word={longest(name)} class={{ long: name.length > 14, longer: name.length > 26 }} {@attach passes}>{name}</h2>
      <p>{#if list?.by}<a class="by" href="@{list.by}">@{list.by}</a>{', '}{/if}{about || (songs.length ? `${songs.length.toLocaleString('en')} ${songs.length === 1 ? 'song' : 'songs'}` : empty || 'No songs yet.')}</p>
    </section>
    <div class="act">
      {#if band}<Round icon={follows(key) ? 'starred' : 'star'} on={!!(follows(key))} lamp="warm" aria-label="Follow" aria-pressed={!!follows(key)} onclick={() => toggleFollow(key)} />
        <Round icon="rabbit" on={!!(isSimilar)} lamp="pink" role="switch" aria-checked={isSimilar} aria-label="Play Similar Songs" onclick={similar} />{/if}
      {#if own}<Round icon="edit" aria-label="Edit" onclick={() => { editing = true; scrollTo(0, 0); }} /><Round icon="plus" aria-label="Add Songs" onclick={add} />{/if}
      {#if list && !band && !list.like}<ListActs {list} {player} />{/if}
      <span class={['where', { gone, long: name.length > 14 }]} aria-hidden="true">{name}</span>
      {#if songs.length}<Round icon="any" on={!!(on && player.shuffle === 'list')} lamp="warm" aria-label="Random" aria-pressed={on && player.shuffle === 'list'} onclick={random} />
        <Play {live} onclick={play} />{/if}
    </div>
    {#if letters.length}<Letters {letters} bind:letter pick={(l) => { last = l; }} />{/if}
    {@render links?.()}
    <div class="rows">{#each shown as s, i (s.id)}<Row song={s} {player} play={playSong} {rate} own={band} note={list?.note?.(s)} place={list?.ranked && i + 1} />{/each}</div>
    {#if own && !songs.length}<Line icon="plus" name="Add Songs" onclick={add} />{/if}
    {@render more?.()}
  {/if}
</div>
