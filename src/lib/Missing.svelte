<script>
  // Songs that play nowhere yet. Search one, find it, paste the link, and it is back on the site.
  import LinkBox from './LinkBox.svelte';
  import Button from './Button.svelte';
  import { setVideo, readLink } from './marks.svelte.js';
  let { songs, admin } = $props(); // only the server can look up what bandcamp's player needs
  let box, text = $state(''), wrong = $state(''), song = $state.raw(null), done = $state([]), plays = $state(0);
  const look = (s) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${s.name} ${s.title}`);
  function ask(s) { song = s; text = wrong = ''; box.showModal(); }
  function save(e) {
    e.preventDefault();
    const video = readLink(text);
    if (!video || (!video.v && !admin)) { wrong = `paste the link of one song on youtube${admin ? ', soundcloud or bandcamp' : ' or soundcloud'}`; return; }
    setVideo(song, video);
    done = [...done, song.id];
    plays += 1;
    box.close();
  }
</script>

<main class="body">
  <div id="to-find">
    {#each songs as s (s.id)}
      <div class="line">
        <a href={look(s)} target="_blank" rel="noopener">{s.name}<small>{s.title}</small></a>
        {#if admin}<Button onclick={() => ask(s)}>{done.includes(s.id) ? 'added' : 'add link'}</Button>{/if}
      </div>
    {/each}
  </div>
</main>
{#if plays}<div id="reload"><Button onclick={() => location.reload()}>{plays} added. reload to play {plays === 1 ? 'it' : 'them'}</Button></div>{/if}

<LinkBox bind:box bind:text name={song && `${song.name}, ${song.title}`} {wrong} {save} says="Link to the song" hint={admin ? 'youtube, soundcloud or bandcamp' : 'youtube or soundcloud'} />
