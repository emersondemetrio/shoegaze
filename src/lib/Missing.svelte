<script>
  // Songs that play nowhere yet. Search one, find it, paste the link, and it is back on the site.
  import { setVideo, readLink } from './marks.svelte.js';
  let { songs } = $props();
  let box, text = $state(''), wrong = $state(''), song = $state.raw(null), done = $state([]), plays = $state(0), later = $state(false);
  const look = (s) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${s.name} ${s.title}`);
  function ask(s) { song = s; text = wrong = ''; box.showModal(); }
  function save(e) {
    e.preventDefault();
    const video = readLink(text);
    if (!video) { wrong = 'paste the link of one song on youtube, soundcloud or bandcamp'; return; }
    setVideo(song, video);
    done = [...done, song.id];
    if (video.v) plays += 1; else later = true;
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
{#if plays}<div id="reload"><button onclick={() => location.reload()}>{plays} added. reload to play {plays === 1 ? 'it' : 'them'}</button></div>
{:else if later}<div id="reload"><button onclick={() => scrollTo({ top: 0 })}>added. a bandcamp song plays after "keep on github"</button></div>{/if}

<dialog id="paste" bind:this={box} aria-labelledby="paste-h">
  <form onsubmit={save}>
    {#if song}<h2 id="paste-h">{song.name}, {song.title}</h2>{/if}
    <input type="text" inputmode="url" bind:value={text} placeholder="youtube, soundcloud or bandcamp" aria-label="Link to the song" />
    <p role="alert">{wrong}</p>
    <div><button type="button" onclick={() => box.close()}>cancel</button><button type="submit">save</button></div>
  </form>
</dialog>
