<script>
  // Every play, one after the other, the latest first. The same song as often as you played it. It is a playlist too.
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  import Play from './Play.svelte';
  import Top from './Top.svelte';
  import Row from './Row.svelte';
  import { playsOf } from './plays.svelte.js';
  import { phone } from './phone.svelte.js';
  let { list, plays, total, player, play, playFrom, random, rate } = $props(); // plays: [{ song, at }]. total: also the ones that are too old to be here
  const on = $derived(player.list === list), live = $derived(on && player.going);
  const years = $derived([...new Set(plays.map((x) => new Date(x.at).getFullYear()))]);
  let year = $state(0), many = $state(150);
  const rows = $derived(plays.map((x, i) => ({ ...x, i, when: new Date(x.at) })).filter((x) => !year || x.when.getFullYear() === year));
  const count = (n) => `${n.toLocaleString('en')} ${n === 1 ? 'play' : 'plays'}`;
  const day = (d) => {
    const ago = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
    return ago === 0 ? 'today' : ago === 1 ? 'yesterday' : d.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
  };
  const days = $derived.by(() => {
    const out = [];
    for (const x of rows.slice(0, many)) { const name = x.when.toDateString(); if (out.at(-1)?.name !== name) out.push({ name, says: day(x.when), rows: [] }); out.at(-1).rows.push(x); }
    return out;
  });
  const note = (x) => { const n = playsOf(x.song)?.p || 1, time = x.when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); return [phone.on && x.song.name, time, n > 1 && `${n} times`].filter(Boolean).join(', '); };
</script>

<Top name="History">
  {#snippet sub()}{total ? count(total) : list.empty}{/snippet}
  {#snippet go()}{#if plays.length}<Play {live} onclick={play} /><Round icon="any" lamp="warm" on={!!(on && player.shuffle === 'list')} title="Random" aria-label="Random" aria-pressed={on && player.shuffle === 'list'} onclick={random} />{/if}{/snippet}
</Top>
<main class="body history">
  {#if years.length > 1}<div class="chips"><Button aria-pressed={!year} onclick={() => { year = 0; }}>All</Button>{#each years as y (y)}<Button aria-pressed={year === y} onclick={() => { year = y; many = 150; }}>{y}</Button>{/each}</div>{/if}
  {#each days as d (d.name)}<h3>{d.says} <small>{count(d.rows.length)}</small></h3>
    <div class="rows">{#each d.rows as x (x.at + x.song.id)}<Row song={x.song} {player} play={() => playFrom(x.i)} {rate} note={note(x)} />{/each}</div>{/each}
  {#if rows.length && rows.length <= many && new Date(rows.at(-1).at) < new Date(2026, 11, 31)}<p class="tell">Before 31 December 2026, only the last play of each song was kept.</p>{/if}
  {#if rows.length > many}<Button class="more1" onclick={() => { many += 300; }}>More</Button>{/if}
</main>
