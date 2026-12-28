<script>
  // Songs that have no video that plays here. Search one, find it, paste the link, and it is back on the site.
  import { setVideo, readLink } from './marks.svelte.js';
  let { songs } = $props();
  let box, text = $state(''), wrong = $state(''), song = $state.raw(null), done = $state([]);
  const look = (s) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${s.name} ${s.title}`);
  function ask(s) { song = s; text = wrong = ''; box.showModal(); }
  function save(e) {
    e.preventDefault();
    const video = readLink(text);
    if (!video) { wrong = 'that is not a youtube link'; return; }
    setVideo(song, video);
    done = [...done, song.id];
    box.close();
  }
</script>

<div id="index">
  <h2 id="cat-title">Songs to find</h2>
  <div id="to-find">
    {#each songs as s (s.id)}
      <div class="line">
        <a href={look(s)} target="_blank" rel="noopener">{s.name}<small>{s.title}</small></a>
        <button onclick={() => ask(s)}>{done.includes(s.id) ? 'added' : 'add link'}</button>
      </div>
    {/each}
  </div>
</div>
{#if done.length}<div id="reload"><button onclick={() => location.reload()}>{done.length} added. reload to play {done.length === 1 ? 'it' : 'them'}</button></div>{/if}

<dialog id="paste" bind:this={box} aria-labelledby="paste-h">
  <form onsubmit={save}>
    {#if song}<h2 id="paste-h">{song.name}, {song.title}</h2>{/if}
    <input type="text" inputmode="url" bind:value={text} placeholder="youtube link" aria-label="YouTube link" />
    <p role="alert">{wrong}</p>
    <div><button type="button" onclick={() => box.close()}>cancel</button><button type="submit">save</button></div>
  </form>
</dialog>
