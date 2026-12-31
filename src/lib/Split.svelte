<script>
  // Splits a video that is a whole album into its songs. Only for the admin.
  // Find the songs, paste a list, or mark them while you listen. Each line plays from its second, so you can check it.
  import Icon from './Icon.svelte';
  import { clock, seconds, readList, lookUp } from './split.js';
  let { player, playAt, save } = $props(); // playAt: plays the album from a second of its video
  let box, whole = $state.raw(null), rows = $state([]), text = $state(null), busy = $state(false), says = $state(''), was = false, n = 0;
  const video = $derived(whole?.videos.find((x) => x.v === whole.split?.v) || whole?.videos.find((x) => !x.on));
  // The second of the video that plays now, if it is this one.
  const now = $derived(player.song && !player.kept && player.video?.v === video?.v ? player.video.t + player.time : null);
  const start = $derived(video?.t || 0), end = $derived(video?.e || 0);
  const row = ({ t, title }) => ({ key: ++n, time: clock(t), title });
  const good = $derived(rows.map((r) => ({ t: seconds(r.time), title: r.title.trim() })));
  const wrong = $derived(good.findIndex((x) => x.t === null || !x.title || x.t < start || (end && x.t >= end)));
  const on = $derived(now === null ? -1 : good.reduce((best, x, i) => (x.t !== null && x.t <= now + 0.5 && (best < 0 || x.t >= good[best].t) ? i : best), -1));
  export function open(song) { whole = song; was = !!song.split; rows = (song.split?.songs || []).map(row); text = null; says = ''; busy = false; box.showModal(); }
  async function find() {
    busy = true; says = '';
    const x = await lookUp(whole.artist, whole.title, end - start).catch(() => null), it = whole;
    busy = false;
    if (it !== whole) return;
    if (!x) { says = 'not found. paste a list, or mark the songs while you listen'; return; }
    rows = x.songs.map((s) => row({ ...s, t: s.t + start }));
    const off = Math.round(x.long - (end - start));
    says = Math.abs(off) > 20 ? `the record is ${clock(x.long)} and the video ${clock(end - start)}, so check the times` : 'check the times, then save';
  }
  function read() { const x = readList(text); if (!x.length) { says = 'write one song per line, with its time: 3:45 Name'; return; } rows = x.map(row); text = null; says = ''; }
  function mark() { rows = [...rows, row({ t: Math.floor(now), title: `part ${rows.length + 1}` })].sort((a, b) => (seconds(a.time) ?? 0) - (seconds(b.time) ?? 0)); }
  function done(e) { e.preventDefault(); if (text !== null) { read(); return; } if (rows.length < 2 || wrong >= 0) return; save(whole, { v: video.v, songs: $state.snapshot(good).sort((a, b) => a.t - b.t) }); }
</script>

<dialog id="split" bind:this={box} aria-label="Split into songs">
  {#if whole}<form onsubmit={done}>
    <h2>split into songs</h2>
    <p class="of">{whole.title}, {whole.name}{end ? `, ${clock(end - start)}` : ''}</p>
    {#if text !== null}
      <!-- svelte-ignore a11y_autofocus -->
      <textarea autofocus bind:value={text} rows="10" aria-label="List of songs" placeholder={'0:00 First song\n3:45 Second song'}></textarea>
      <div class="how2"><button type="button" onclick={() => { text = null; says = ''; }}>back</button><button type="button" class="yes" onclick={read}>use this list</button></div>
    {:else}
      <div class="how2"><button type="button" disabled={busy} onclick={find}><Icon name="find" />{busy ? 'looking' : 'find the songs'}</button><button type="button" onclick={() => { text = rows.map((r) => `${r.time} ${r.title}`).join('\n'); says = ''; }}><Icon name="list" />paste a list</button>
        {#if now === null}<button type="button" onclick={() => playAt(whole, start)}><Icon name="go" />listen</button>{:else}<button type="button" onclick={mark}><Icon name="plus" />mark {clock(now)}</button>{/if}</div>
      <ol>{#each rows as r, i (r.key)}
        <li class={{ now: i === on, wrong: i === wrong }}>
          <button type="button" class="i" title="play from here" aria-label="Play from {r.time}" disabled={good[i].t === null} onclick={() => playAt(whole, good[i].t)}><Icon name="go" /></button>
          <input class="time" bind:value={r.time} aria-label="Time" inputmode="numeric" />
          <button type="button" class="i" title="starts now" aria-label="It starts now" disabled={now === null} onclick={() => { r.time = clock(now); }}><Icon name="clock" /></button>
          <input bind:value={r.title} aria-label="Name" maxlength="200" />
          <button type="button" class="i" title="take out" aria-label="Take out" onclick={() => { rows = rows.filter((x) => x !== r); }}><Icon name="close" /></button>
        </li>{/each}</ol>
      {#if says || wrong >= 0}<p role="status">{wrong >= 0 ? `line ${wrong + 1} needs a time inside the video, and a name` : says}</p>{/if}
      <div class="end2">{#if was}<button type="button" onclick={() => save(whole, null)}>one song again</button>{/if}<s></s><button type="button" onclick={() => box.close()}>cancel</button><button class="yes" disabled={rows.length < 2 || wrong >= 0}>save{rows.length > 1 ? ` ${rows.length} songs` : ''}</button></div>
    {/if}
  </form>{/if}
</dialog>
