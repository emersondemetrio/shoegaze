<script module>
  let last = ''; // what you looked for is still there when you come back
</script>
<script>
  // Find a song, a band or a playlist. With `into`, the songs you tap go in that playlist.
  import { untrack } from 'svelte';
  import Icon from '../lib/Icon.svelte';
  import Row from '../lib/Row.svelte';
  import Shelf from './Shelf.svelte';
  import { cover } from '../lib/covers.js';
  import { fold } from '../lib/catalog.js';
  import { holds, putIn, takeFrom } from '../lib/lists.svelte.js';
  import Top from '../lib/Top.svelte';
  import { skyline } from './skyline.js';
  let { all, lists, artists, every, player, pick, playList, playAny, rate, into, done, similar, icon, query } = $props(); // query: on a computer the field is at the top of the window
  let text = $state(untrack(() => (into ? '' : last))), more = $state(1);
  $effect(() => { if (!into) last = text; });
  $effect(() => { void query; more = 1; });
  const words = $derived(fold(query ?? text).split(' ').filter(Boolean));
  const has = (hay) => words.every((w) => hay.includes(w));
  const rank = (name) => { const f = fold(name), q = words.join(' '); return f === q ? 0 : f.startsWith(q) ? 1 : ` ${f}`.includes(` ${q}`) ? 2 : 3; };
  const names = $derived([...artists.values()].map((a) => ({ list: a, text: `${fold(a.name)} ${a.songs[0].by}` })));
  const titles = $derived(lists.map((l) => ({ list: l, text: fold(l.name) })));
  const best = (some, n) => some.filter((x) => has(x.text)).sort((a, b) => rank(a.list.name) - rank(b.list.name) || b.list.songs.length - a.list.songs.length).slice(0, n).map((x) => x.list);
  const found = $derived(words.length && !into ? [...best(names, 5), ...best(titles, 4)] : []);
  const songs = $derived(words.length ? all.filter((s) => has(s.text) && player.playable(s)).map((s) => [Math.min(rank(s.title), rank(s.name)), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) : []);
  // A few bands to look at. Others tomorrow.
  const day = Math.floor(Date.now() / 86400000), some = untrack(() => every.filter((a) => a.songs.length > 1).map((a, i) => [Math.imul(i + 1, 2654435761 + day * 7919) >>> 0, a]).sort((a, b) => a[0] - b[0]).slice(0, 14).map((x) => x[1]));
  const TILES = [['all', 'any', 'Any song', playAny], ['bands', 'people', 'Bands', '#bands'], ['98', 'disc', 'Compilations', '#compilations'], ['ir3m', 'lib', 'Playlists', '#library'], ['sim', 'rabbit', 'Like the last song', similar], ['A to Z', 'list', 'All songs', '#all']];
</script>

{#if query !== undefined}<Top name={into ? `Add to ${into.name}` : query.trim() || 'Search'}>{#snippet sub()}{into && !words.length ? 'search a song or a band' : ''}{/snippet}{#snippet go()}{#if into}<button class="p" onclick={done}><Icon name="check" />done</button>{/if}{/snippet}</Top>{/if}
<div class={['pn', 'psearch', { into, body: query !== undefined }]}>
  {#if query === undefined}<form class="field" {@attach skyline} onsubmit={(e) => { e.preventDefault(); document.activeElement?.blur(); }}>
    {#if into}<p><b>add to {into.name}</b><button onclick={done} type="button">done</button></p>{/if}
    <label><Icon name="find" /><input type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder={into ? 'song or band' : 'song, band or playlist'} aria-label="Search" bind:value={text} oninput={() => { more = 1; }} />{#if text}<button type="button" class="i" aria-label="Clear" onclick={(e) => { text = ''; e.currentTarget.parentNode.querySelector('input').focus(); }}><Icon name="close" /></button>{/if}</label>
  </form>{/if}
  {#if words.length}
    {#each found as p (p.n)}{@const live = player.going && player.list === p}<div class="prow"><a class="main" href="#{p.n}"><span class={['c', { round: p.artist }]}><canvas width="60" height="60" {@attach cover(p.artist ? p.songs[0].artist : 'list ' + (p.was || p.n))}></canvas>{#if icon(p)}<Icon name={icon(p)} />{/if}</span><span class="n"><b>{p.name}</b><small>{p.artist ? 'band' : 'playlist'}, {p.songs.length} {p.songs.length === 1 ? 'song' : 'songs'}</small></span></a>{#if p.songs.length}<button class="i" aria-label="Play {p.name}" onclick={() => playList(p)}><Icon name={live ? 'pause' : 'go'} /></button>{/if}</div>{/each}
    {#each songs.slice(0, 40 * more) as s (s.id)}
      {#if into}{@const inside = holds(into, s)}<div class="prow"><button class="main" aria-pressed={inside} onclick={() => (inside ? takeFrom(into, s) : putIn(into, s))}><span class="c"><canvas width="60" height="60" {@attach cover(s.artist)}></canvas></span><span class="n"><b>{s.title}</b><small>{s.name}</small></span><i class={['tick', { set: inside }]}><Icon name={inside ? 'check' : 'plus'} /></i></button></div>
      {:else}<Row song={s} {player} play={pick} {rate} />{/if}
    {/each}
    {#if songs.length > 40 * more}<button class="more" onclick={() => { more++; }}>{(songs.length - 40 * more).toLocaleString('en')} more</button>{/if}
    {#if !songs.length && !found.length}<p class="none">no results</p>{/if}
  {:else if !into}
    {#if query === undefined}<div class="sky6">{#each TILES as [paint, name, says, go] (says)}
      {#if typeof go === 'string'}<a href={go}><canvas width="80" height="80" {@attach cover('list ' + paint)}></canvas>{says}<Icon {name} /></a>
      {:else}<button onclick={go}><canvas width="80" height="80" {@attach cover('list ' + paint)}></canvas>{says}<Icon {name} /></button>{/if}{/each}</div>{/if}
    <Shelf name="Bands" round lists={some} {player} play={playList} />
  {/if}
</div>
