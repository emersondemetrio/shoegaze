<script>
  // Everything that is not the player. It comes in from the right, and on a phone from the left.
  import Icon from './Icon.svelte';
  let { own, moods, list, art, player, flip, playlists, atoz, visit, playMood, yolo, picture, home, keep, follows } = $props();
  let box, up = $state(false);
  export function open() { up = true; box.showModal(); }
  const then = (what) => () => { box.close(); what(); };
  const waiting = $derived(up ? keep() : null);
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog id="menu" bind:this={box} aria-label="Menu" onclose={() => { up = false; }} onclick={(e) => { if (e.target === box) box.close(); }}>
  <div class="in">
    <div class="head"><button class="name" onclick={then(home)}>shoegaze</button><button class="shut" aria-label="Close" onclick={() => box.close()}><Icon name="close" /></button></div>
    <button class="line" onclick={then(playlists)}><Icon name="list" />Playlists</button>
    <button class="line" aria-current={!art && !list ? 'page' : undefined} onclick={then(atoz)}><b>A</b>A to Z</button>
    {#each own as p, i (p.n)}<button class="line" aria-current={!art && p === list ? 'page' : undefined} onclick={then(() => visit(p))}><Icon name={['starred', 'rank', 'nope'][i]} />{p.name}</button>{/each}
    <button class="line" onclick={then(follows)}><Icon name="starred" />Bands I follow</button>
    <h2>play something</h2>
    <div class="feels">{#each moods as p (p.n)}<button class={p.mood} onclick={then(() => playMood(p))}>{p.mood}</button>{/each}<button class="any" aria-label="YOLO: a random moment of a random compilation" onclick={then(yolo)}>YOLO</button></div>
    <div class="end">
      <button class="line" aria-current={art ? 'page' : undefined} onclick={then(picture)}><Icon name="art" />Shoegaze yourself</button>
      <button class="line autoplay" role="switch" aria-checked={player.autoplay} onclick={() => flip('autoplay')}><Icon name="go" /><span>Autoplay</span><i></i></button>
      {#if player.shuffle}<button class="line autoplay" role="switch" aria-checked={player.dice} onclick={() => flip('dice')}><Icon name="dice" /><span>Random ignores my grades</span><i></i></button>{/if}
      {#if waiting?.count}<a class="keep" target="_blank" rel="noopener" href={waiting.url}>{waiting.count} {waiting.count === 1 ? 'change' : 'changes'} only in this browser. keep on github</a>{/if}
    </div>
  </div>
</dialog>
