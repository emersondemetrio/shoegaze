<script>
  // Paste a YouTube link, look at what it brings, save it. Only for the admin. What is in the link is read in add.js.
  // It looks like the playlist it will be: its name, its record, its songs. Every name can be written over, and a song plays from its second.
  import Top from './Top.svelte';
  import Cover from './Cover.svelte';
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  import Sleeve from '../desk/Sleeve.svelte';
  import { clock, seconds } from './split.js';
  import { cut, readAll, readYouTube, stateOf, same, songId, toSave } from './add.js';
  import { newName } from './lists.svelte.js';
  import { phone } from './phone.svelte.js';
  let { all, ask, playAt, split, done } = $props(); // all: every song, also the ones without a video. ask(path, body): the database. playAt(row, second): plays a video that is not here yet. split: opens the box that cuts a video into songs
  const here = $derived(new Map(all.map((s) => [same({ artist: s.artist, title: s.title }), s]))), names = $derived(new Set(all.map((s) => s.by)));
  const have = (r) => here.get(same(r)), known = (name) => names.has(same({ artist: name, title: '' }).slice(0, -1));
  let text = $state(''), busy = $state(''), wrong = $state(''), found = $state([]), only = $state(''), list = $state(''), naming = $state(false);
  const rows = $derived(found.flatMap((x) => x.rows)), count = (state) => rows.filter((r) => r.state === state).length;
  const n = (x, what = 'song') => `${x.toLocaleString('en')} ${what}${x === 1 ? '' : 's'}`;
  const songs = $derived(found.filter((x) => x.kind === 'song')), sets = $derived(found.filter((x) => x.kind !== 'song'));
  const shown = (some) => (only ? some.filter((r) => r.state === only) : some);

  let whole = $state.raw(null), latest = $state([]); // whole: the other thing the link has, its playlist or its video. latest: what was added with each link
  ask('shoegaze/added').then((x) => { latest = x.list || []; }).catch(() => {});
  async function takeBack(x) { busy = 'Taking It Back'; const y = await ask('shoegaze/added', { takeBack: x.batch }).catch(() => ({ said: 'No connection. Try again.' })); if (y.list) done('add'); else { busy = ''; wrong = y.said; } }
  const ago = (at) => new Date(at).toLocaleDateString('en', { day: 'numeric', month: 'short' });

  async function look(e, from) {
    e?.preventDefault();
    const link = from ? { ...from } : readYouTube(text);
    if (!link) { wrong = 'Paste a link to a video or a playlist on YouTube.'; return; }
    wrong = ''; busy = 'Reading';
    // A link may have a video and its playlist. One of them is read, and the other one is offered.
    let first = link.list && link.first !== 'video' ? 'list' : 'video';
    const offer = () => { whole = link.video && link.list ? { ...link, first: first === 'list' ? 'video' : 'list' } : null; };
    const read = (what) => ask('shoegaze/look', what, { signal: AbortSignal.timeout(180000) }).catch(() => ({ said: 'No connection. Try again.' }));
    const one = () => read({ videos: [link.video] });
    let x = await (first === 'list' ? read({ list: link.list, video: link.mix ? link.video : '' }) : one());
    // One compilation out of a playlist with many would take minutes, and some playlists are private. Then it is the video.
    if (!from && first === 'list' && link.video && !(x.videos?.filter((v) => v.more).length <= 8)) { first = 'video'; x = await one(); }
    offer();
    if (!x.videos) { busy = ''; wrong = x.said || 'That did not work. Try again.'; return; }
    // The long ones of a playlist may be many songs: their descriptions come too, a few at a time.
    const long = x.videos.filter((v) => v.more).map((v) => v.v), full = new Map();
    let stopped = '';
    for (let i = 0; i < long.length && !stopped; i += 4) {
      busy = `Reading ${i + 1} of ${long.length}`;
      const y = await read({ videos: long.slice(i, i + 4) });
      for (const v of y.videos || []) full.set(v.v, v);
      if (!y.videos && !/gone/.test(y.said || '')) stopped = `YouTube stopped after ${full.size} of ${long.length} long videos. These are the ones it gave.`;
    }
    x.videos = x.videos.filter((v) => !v.more || full.has(v.v)).map((v) => (v.more ? { ...full.get(v.v), len: v.len } : v));
    busy = ''; wrong = stopped;
    found = readAll(x, { known, have }); only = '';
    naming = false; list = x.name || sets[0]?.name || (found.length > 1 ? 'New Songs' : '');
    if (!found.length && !wrong) wrong = 'None of these videos can play on other sites.';
  }
  const play = async (r) => { r.song = have(r)?.id || await songId(r.artist, r.title); playAt($state.snapshot(r)); };
  const again = (r) => { wrong = ''; r.sure = true; r.state = stateOf(r, have); };
  const turn = (r) => { [r.artist, r.title] = [r.title, r.artist]; again(r); };
  const drop = (r) => { for (const x of found) x.rows = x.rows.filter((y) => y !== r); found = found.filter((x) => x.rows.length); };
  // One video, one row, and long enough to be more.
  const cuttable = (r) => found.find((x) => x.v === r.v && x.kind === 'song' && x.rows.length === 1 && !(x.len && x.len < 360));
  const scissors = (r) => split({ id: 'new ' + r.v, artist: r.artist, name: r.artist, title: r.title, videos: [{ v: r.v, t: r.t, e: r.e }] }, {
    playAt: async (_, second) => playAt({ ...$state.snapshot(r), song: have(r)?.id || await songId(r.artist, r.title) }, second),
    save: (_, { songs: cuts }) => { found = found.map((x) => (x.v === r.v ? cut($state.snapshot(x), cuts, have) : x)); if (found.length === 1 && found[0].kind !== 'song') list = found[0].name; },
  });
  const time = (r, value) => { const t = seconds(value); if (t !== null) r.t = t; };
  async function save() {
    if (count('check') && rows.some((r) => !r.artist.trim() || !r.title.trim())) { only = 'check'; wrong = 'A song here has no name or no band. Write it, or leave it out.'; return; }
    wrong = ''; busy = 'Saving';
    const what = await toSave($state.snapshot(found), { name: list.trim().slice(0, 100), have, newList: newName });
    const x = await ask('shoegaze/add', what, { signal: AbortSignal.timeout(120000) }).catch(() => ({ said: 'No connection. Try again.' }));
    busy = '';
    if (x.status === 200) done(what.lists[0]?.id || 's/' + what.rows[0].song); else wrong = x.said || 'That did not work. Try again.';
  }
</script>

{#snippet line(r)}
  {@const old = have(r)}
  <div class={['new1', r.state]}>
    <Button plain class="c" aria-label="Play {r.title}" onclick={() => play(r)}>{#if old}<Cover song={old} />{:else}<Cover of={r.artist || r.title} />{/if}</Button>
    <input class="t" bind:value={r.title} oninput={() => again(r)} placeholder="Song" aria-label="Song" />
    <input class="b" bind:value={r.artist} oninput={() => again(r)} placeholder="Band" aria-label="Band" />
    <span class="st">{r.state === 'here' ? 'Already Here' : r.state === 'check' ? 'Check This One' : ''}</span>
    {#if r.state === 'check' && r.artist && r.title}<Round icon="swap" title="Swap Band and Song" aria-label="Swap Band and Song" onclick={() => turn(r)} />{/if}
    {#if cuttable(r)}<Round icon="cut" title="Split the Video into Its Songs" aria-label="Split the Video into Its Songs" onclick={() => scissors(r)} />{/if}
    {#if r.t || rows.some((y) => y.v === r.v && y !== r)}<input class="at" value={clock(r.t)} onchange={(e) => time(r, e.target.value)} aria-label="Starts At" />{/if}
    <Round icon="close" title="Leave It Out" aria-label="Leave Out {r.title}" onclick={() => drop(r)} />
  </div>
{/snippet}

{#if !rows.length}
  <Top name="Add">
    {#snippet sub()}A song, an album, a compilation or a playlist.{/snippet}
    {#snippet go()}<form class="paste" onsubmit={look}><!-- svelte-ignore a11y_autofocus --><input autofocus type="url" inputmode="url" bind:value={text} placeholder="YouTube Link" aria-label="YouTube Link" autocomplete="off" /><Round fill type="submit" icon="find" title="Read It" aria-label="Read It" disabled={!!busy} /></form>{/snippet}
  </Top>
  <main class="body add"><p class="tell" role="status">{wrong || (busy && `${busy}...`)}</p>
    {#if latest.length}<h3>Added</h3>{#each latest as x (x.batch)}<div class="was1"><Cover of={'list ' + x.name} /><div><b>{x.name}</b><small>{n(x.songs)}, {ago(x.at)}</small></div><Button disabled={!!busy} onclick={() => takeBack(x)}>Take Back</Button></div>{/each}{/if}</main>
{:else}
  <Top name={list || found[0].name}>
    {#snippet sub()}{n(rows.length)}{#if sets.length + songs.length > 1}, from {n(found.length, 'video')}{/if}{/snippet}
    {#snippet go()}<Button icon="check" class="p" disabled={!!busy} onclick={save}>Add {rows.length.toLocaleString('en')} {rows.length === 1 ? 'Song' : 'Songs'}</Button>{#if list}<Round icon="edit" title="Change the Name" aria-label="Change the Name" aria-expanded={naming} onclick={() => { naming = !naming; }} />{/if}<Round icon="close" title="Start Over" aria-label="Start Over" onclick={() => { found = []; text = ''; }} />{/snippet}
    {#snippet side()}{#if !phone.on}<Sleeve small name={list || found[0].name} paint={'list ' + (list || found[0].name)} live={false} play={() => play(rows[0])} />{/if}{/snippet}
  </Top>
  <main class="body add">
    {#if wrong || busy}<p class="tell" role="alert">{wrong || `${busy}...`}</p>{/if}
    {#if naming}<!-- svelte-ignore a11y_autofocus --><input class="called" autofocus bind:value={list} maxlength="100" aria-label="Name of the Playlist" onkeydown={(e) => { if (e.key === 'Enter') naming = false; }} />{/if}
    <div class="chips pick"><Button aria-pressed={!only} onclick={() => { only = ''; }}>All {rows.length}</Button>{#each [['new', 'New'], ['here', 'Here'], ['check', 'Check']] as [state, says] (state)}{#if count(state)}<Button aria-pressed={only === state} onclick={() => { only = only === state ? '' : state; }}>{says} {count(state)}</Button>{/if}{/each}</div>
    {#if whole}<div class="chips from1"><Button icon={whole.first === 'list' ? 'lib' : 'youtube'} disabled={!!busy} onclick={() => look(null, whole)}>{whole.first === 'video' ? 'Only the Video of the Link' : whole.mix ? 'Read the Mix' : 'Read the Whole Playlist'}</Button></div>{/if}
    {#if songs.length}{#if sets.length}<h3>Songs <small>{songs.length}</small></h3>{/if}<div class="news">{#each shown(songs.flatMap((x) => x.rows)) as r (r.key)}{@render line(r)}{/each}</div>{/if}
    {#each sets as x (x.v)}{@const some = shown(x.rows)}{#if some.length}
      {#if found.length > 1}<h3>{x.name} <small>{x.rows.length}</small></h3>{/if}
      <div class="news">{#each some as r (r.key)}{@render line(r)}{/each}</div>{/if}{/each}
  </main>
{/if}
