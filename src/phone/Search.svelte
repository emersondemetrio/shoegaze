<script module>
  let last = ''; // what you looked for is still there when you come back
</script>
<script>
  // Find a song, a band or a playlist. With `into`, the songs you tap go in that playlist.
  import Line from './Line.svelte';
  import Cover from '../lib/Cover.svelte';
  import Button from '../lib/Button.svelte';
  import Round from '../lib/Round.svelte';
  import { untrack } from 'svelte';
  import Icon from '../lib/Icon.svelte';
  import Play from '../lib/Play.svelte';
  import Row from '../lib/Row.svelte';
  import Shelf from './Shelf.svelte';
  import { fold } from '../lib/catalog.js';
  import { holds, putIn, takeFrom } from '../lib/lists.svelte.js';
  import Top from '../lib/Top.svelte';
  import { skyline } from './skyline.js';
  let { all, lists, artists, every, player, pick, playList, playAny, another, anyOn, rate, into, done, similar, icon, query } = $props(); // query: on a computer the field is at the top of the window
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
  const TILES = [['all', 'any', 'All Songs', playAny], ['bands', 'people', 'Bands', 'bands'], ['98', 'disc', 'Compilations', 'compilations'], ['ir3m', 'lib', 'Playlists', 'library'], ['sim', 'rabbit', 'Follow the White Rabbit', similar], ['fav', 'star', 'Favorites', 'favorites']];
</script>

{#if query !== undefined}<Top name={into ? `Add to ${into.name}` : query.trim() || 'Search'}>{#snippet sub()}{into && !words.length ? 'Search a song or a band.' : ''}{/snippet}{#snippet go()}{#if into}<Button icon="check" class="p" onclick={done}>Done</Button>{/if}{/snippet}</Top>{/if}
<div class={['pn', 'psearch', { into, body: query !== undefined }]}>
  {#if query === undefined}<form class="field" {@attach skyline} onsubmit={(e) => { e.preventDefault(); document.activeElement?.blur(); }}>
    {#if into}<p><b>Add to {into.name}</b><Button onclick={done} type="button">Done</Button></p>{/if}
    <label><Icon name="find" /><input type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder={into ? 'Song or band' : 'Song, band or playlist'} aria-label="Search" bind:value={text} oninput={() => { more = 1; }} />{#if text}<Round icon="close" aria-label="Clear" onclick={(e) => { text = ''; e.currentTarget.parentNode.querySelector('input').focus(); }} />{/if}</label>
  </form>{/if}
  {#if words.length}
    {#each found as p (p.n)}{@const live = player.plays(p)}<Line href={p.n} round={p.artist} band={p.artist && p.songs[0]} paint={p.artist ? p.songs[0].artist : 'list ' + (p.was || p.n)} icon={icon(p)} name={p.name} small={`${p.artist ? 'Band' : 'Playlist'}, ${p.songs.length} ${p.songs.length === 1 ? 'song' : 'songs'}`}>{#if p.songs.length}<Play small {live} of={p.name} onclick={() => playList(p)} />{/if}</Line>{/each}
    {#each songs.slice(0, 40 * more) as s (s.id)}
      {#if into}{@const inside = holds(into, s)}<Line song={s} name={s.title} small={s.name} tick={inside} empty="plus" onclick={() => (inside ? takeFrom(into, s) : putIn(into, s))} />
      {:else}<Row song={s} {player} play={pick} {rate} />{/if}
    {/each}
    {#if songs.length > 40 * more}<Button class="more" onclick={() => { more++; }}>{(songs.length - 40 * more).toLocaleString('en')} More</Button>{/if}
    {#if !songs.length && !found.length}<p class="none">No results.</p>{/if}
  {:else if !into}
    {#if query === undefined}<div class="sky6">{#each TILES as [paint, name, says, go] (says)}
      {#if typeof go === 'string'}<a href={go}><Cover of={'list ' + paint} size={80} />{says}<Icon {name} /></a>
      {:else}{@const live = player.going && (name === 'any' ? anyOn : player.similar)}<div><Cover of={'list ' + paint} size={80} />{says}<Play class="all6" {live} of={says} onclick={go}>{#snippet children(icon)}<Round as="i" fill {icon} class="pp" />{/snippet}</Play>{#if name !== 'any'}<Icon {name} />{:else if anyOn}<Round class="again" icon="any" aria-label="Another Song at Random" onclick={another} />{/if}</div>{/if}{/each}</div>{/if}
    <Shelf name="Bands" round lists={some} {player} play={playList} />
  {/if}
</div>
