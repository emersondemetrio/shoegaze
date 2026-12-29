<script>
  // The dropdown: every playlist, or every song when A to Z is open.
  import { tick } from 'svelte';
  import Icon from './Icon.svelte';
  import SongRow from './SongRow.svelte';
  import { SKIES, seed } from './skies.js';
  let { own, moods, tofind, mine, volumes, all, list, song, player, visit, pick, rate } = $props();
  let box, up = $state(false);

  const parts = $derived([['', own], ['moods', moods], ['my playlists', mine.filter((p) => !p.mix)], ['mixes i saved', mine.filter((p) => p.mix)], ['compilations', volumes], ...(tofind.songs.length ? [['no video yet', [tofind]]] : [])]);
  export async function open(toMine) {
    up = true;
    await tick();
    box.showModal();
    if (toMine) box.scrollTop = box.querySelector('h3').offsetTop - 70;
    else box.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
  }
  const jump = (title) => { box.scrollTop = [...box.querySelectorAll('h3')].find((h) => h.textContent === title).offsetTop - box.querySelector('.top').offsetHeight; };
  const letters = $derived([...new Set(all.map((s) => s.letter))]);
  const paint = (p) => {
    const n = Number(p.n) || seed(p.was || p.n) % 97, c = SKIES[(n * 3) % 7].map((x) => `rgb(${x})`);
    return `radial-gradient(75% 55% at ${20 + n * 37 % 60}% ${35 + n * 23 % 40}%,${c[3]},transparent),linear-gradient(${n * 47 % 360}deg,${c[1]},${c[2]})`;
  };
  const about = (p) => (!p.songs.length ? p.empty : `${p.songs.length} ${p.songs.length === 1 ? 'song' : 'songs'}`);
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog id="shelf" bind:this={box} aria-labelledby="shelf-h" onclose={() => { up = false; }} onclick={(e) => { if (e.target === box) box.close(); }}>
  <div class="top"><h2 id="shelf-h">{list ? 'playlists' : 'all songs'}</h2><button id="shelf-close" aria-label="Close" onclick={() => box.close()}><Icon name="close" /></button>
    {#if up && list}<nav id="jump" aria-label="Jump to"><button onclick={() => { box.scrollTop = 0; }}>favorites</button>{#each parts as [title] (title)}{#if title}<button onclick={() => jump(title)}>{title}</button>{/if}{/each}</nav>
    {:else if up}<nav id="jump" class="abc" aria-label="Jump to a letter">{#each letters as l (l)}<button aria-label={l === '#' ? 'Other letters' : l} onclick={() => jump(l === '#' ? 'Other letters' : l)}>{l}</button>{/each}</nav>{/if}
  </div>
  {#if up && list}
    <div id="shelf-list">
      {#each parts as [title, lists] (title)}
        {#if title}<h3>{title}</h3>{/if}
        {#each lists as p (p.n)}
          <button class={{ vol: volumes.includes(p), own: own.includes(p) || p.mood }} aria-current={p === list || undefined} onclick={() => { box.close(); visit(p); }}>
            <i style:background={paint(p)}>{#if own.includes(p)}<Icon name={['starred', 'rank', 'nope'][own.indexOf(p)]} />{:else if p === tofind}<Icon name="find" />{:else}{Number(p.n) || p.name.match(/[\p{L}\p{N}]/u)[0].toUpperCase()}{/if}</i>
            <span>{p.name}<small>{about(p)}</small></span>
          </button>
        {/each}
      {/each}
    </div>
  {:else if up}
    <div id="song-list">
      {#each all as s, i (s.id)}
        {#if s.letter !== all[i - 1]?.letter}<h3>{s.letter === '#' ? 'Other letters' : s.letter}</h3>{/if}
        <SongRow song={s} current={s === song} pick={(x) => { box.close(); pick(x); }} {rate} />
      {/each}
    </div>
  {/if}
</dialog>
