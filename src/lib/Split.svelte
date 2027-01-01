<script>
  // Splits a video that is a whole album into its songs. Only for the admin.
  // Find the songs, paste a list, or mark them while you listen. Each line plays from its second, so you can check it.
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  import Modal from './Modal.svelte';
  import { clock, seconds, readList, lookUp } from './split.js';
  let { player, playAt: playIt, save: saveIt } = $props(); // playAt: plays the album from a second of its video
  let box = $state(), whole = $state.raw(null), rows = $state([]), text = $state(null), other = $state.raw({}), busy = $state(false), says = $state(''), was = false, n = 0;
  const video = $derived(whole?.videos.find((x) => x.v === whole.split?.v) || whole?.videos.find((x) => !x.on));
  // The second of the video that plays now, if it is this one.
  const now = $derived(player.song && !player.kept && player.video?.v === video?.v ? player.video.t + player.time : null);
  const start = $derived(video?.t || 0), end = $derived(video?.e || 0);
  const row = ({ t, title }) => ({ key: ++n, time: clock(t), title });
  const good = $derived(rows.map((r) => ({ t: seconds(r.time), title: r.title.trim() })));
  const wrong = $derived(good.findIndex((x) => x.t === null || !x.title || x.t < start || (end && x.t >= end)));
  const on = $derived(now === null ? -1 : good.reduce((best, x, i) => (x.t !== null && x.t <= now + 0.5 && (best < 0 || x.t >= good[best].t) ? i : best), -1));
  const playAt = (...x) => (other.playAt || playIt)(...x), save = (...x) => { if (other.save) { box.close(); other.save(...x); } else saveIt(...x); };
  // more: another playAt and save, for a video that is not here yet (Add.svelte).
  export function open(song, more = {}) { whole = song; other = more; was = !!song.split; rows = (song.split?.songs || []).map(row); text = null; says = ''; busy = false; box.showModal(); }
  async function find() {
    busy = true; says = '';
    const x = await lookUp(whole.artist, whole.title, end - start).catch(() => null), it = whole;
    busy = false;
    if (it !== whole) return;
    if (!x) { says = 'Not found. Paste a list, or mark the songs while you listen.'; return; }
    rows = x.songs.map((s) => row({ ...s, t: s.t + start }));
    const off = Math.round(x.long - (end - start));
    says = Math.abs(off) > 20 ? `The record is ${clock(x.long)} and the video ${clock(end - start)}, so check the times.` : 'Check the times, then save.';
  }
  function read() { const x = readList(text); if (!x.length) { says = 'Write one song per line, with its time: 3:45 Name'; return; } rows = x.map(row); text = null; says = ''; }
  function mark() { rows = [...rows, row({ t: Math.floor(now), title: `part ${rows.length + 1}` })].sort((a, b) => (seconds(a.time) ?? 0) - (seconds(b.time) ?? 0)); }
  function done(e) { e.preventDefault(); if (text !== null) { read(); return; } if (rows.length < 2 || wrong >= 0) return; save(whole, { v: video.v, songs: $state.snapshot(good).sort((a, b) => a.t - b.t) }); }
</script>

<Modal id="split" bind:box title="Split into Songs" song={whole} sub={whole && `${whole.title}, ${whole.name}${end ? `, ${clock(end - start)}` : ''}`}>
  {#if whole}<form onsubmit={done}>
    {#if text !== null}
      <!-- svelte-ignore a11y_autofocus -->
      <textarea autofocus bind:value={text} rows="10" aria-label="List of Songs" placeholder={'0:00 First Song\n3:45 Second Song'}></textarea>
      <div class="how2"><Button type="button" onclick={() => { text = null; says = ''; }}>Back</Button><Button type="button" class="yes" onclick={read}>Use This List</Button></div>
    {:else}
      <div class="how2"><Button icon="find" type="button" disabled={busy} onclick={find}>{busy ? 'Looking' : 'Find the Songs'}</Button><Button icon="list" type="button" onclick={() => { text = rows.map((r) => `${r.time} ${r.title}`).join('\n'); says = ''; }}>Paste a List</Button>
        {#if now === null}<Button icon="go" type="button" onclick={() => playAt(whole, start)}>Listen</Button>{:else}<Button icon="plus" type="button" onclick={mark}>Mark {clock(now)}</Button>{/if}</div>
      <ol>{#each rows as r, i (r.key)}
        <li class={{ now: i === on, wrong: i === wrong }}>
          <Round icon="go" title="Play from Here" aria-label="Play from {r.time}" disabled={good[i].t === null} onclick={() => playAt(whole, good[i].t)} />
          <input class="time" bind:value={r.time} aria-label="Time" inputmode="numeric" />
          <Round icon="clock" title="Starts Now" aria-label="It starts now" disabled={now === null} onclick={() => { r.time = clock(now); }} />
          <input bind:value={r.title} aria-label="Name" maxlength="200" />
          <Round icon="close" title="Take Out" aria-label="Take Out" onclick={() => { rows = rows.filter((x) => x !== r); }} />
        </li>{/each}</ol>
      {#if says || wrong >= 0}<p role="status">{wrong >= 0 ? `Line ${wrong + 1} needs a time inside the video, and a name.` : says}</p>{/if}
      <div class="end2">{#if was}<Button type="button" onclick={() => save(whole, null)}>One Song Again</Button>{/if}<s></s><Button type="button" onclick={() => box.close()}>Cancel</Button><Button class="yes" disabled={rows.length < 2 || wrong >= 0}>Save{rows.length > 1 ? ` ${rows.length} Songs` : ''}</Button></div>
    {/if}
  </form>{/if}
</Modal>
