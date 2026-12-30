<script>
  // Everything that is not the player. It comes in from the right, and on a phone from the left.
  import Icon from './Icon.svelte';
  import { account } from './account.svelte.js';
  import { SERVER } from './wall.svelte.js';
  let { own, moods, at, player, flip, playMood, yolo, keep } = $props(); // at: the page that is open
  let box, up = $state(false);
  export function open() { up = true; box.showModal(); }
  const then = (what) => () => { box.close(); what(); };
  const waiting = $derived(up ? keep() : null);
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog id="menu" bind:this={box} aria-label="Menu" onclose={() => { up = false; }} onclick={(e) => { if (e.target === box || e.target.closest('a')) box.close(); }}>
  <div class="in">
    <div class="head"><a class="name" href="#">shoegaze</a><button class="shut" aria-label="Close" onclick={() => box.close()}><Icon name="close" /></button></div>
    <a class="line" href="#" aria-current={at === '' ? 'page' : undefined}><Icon name="list" />Playlists</a>
    <a class="line" href="#bands" aria-current={at === 'bands' ? 'page' : undefined}><Icon name="band" />Bands</a>
    <a class="line" href="#all" aria-current={at === 'all' ? 'page' : undefined}><b>A</b>All songs</a>
    {#each own as p, i (p.n)}<a class="line" href="#{p.n}" aria-current={at === p.n ? 'page' : undefined}><Icon name={['starred', 'rank', 'plays', 'unplayed', 'nope'][i]} />{p.name}</a>{/each}
    <h2>moods</h2>
    <div class="feels">{#each moods as p (p.n)}<button class={p.mood} onclick={then(() => playMood(p))}>{p.mood}</button>{/each}<button class="any" aria-label="YOLO: a random moment of a random compilation" onclick={then(yolo)}>YOLO</button></div>
    <div class="end">
      {#if SERVER}<a class="line" href="#account" aria-current={at === 'account' ? 'page' : undefined}><Icon name="person" />{account.token ? (account.admin ? 'Account, admin' : 'Account') : 'Sign in'}</a>{/if}
      <a class="line" href="#art" aria-current={at === 'art' ? 'page' : undefined}><Icon name="art" />Shoegaze yourself</a>
      {#if player.shuffle}<button class="line switch" role="switch" aria-checked={player.dice} onclick={() => flip('dice')}><Icon name="dice" /><span>Random ignores grades</span><i></i></button>{/if}
      {#if waiting?.count}{#if waiting.url}<a class="keep" target="_blank" rel="noopener" href={waiting.url}>save {waiting.count} {waiting.count === 1 ? 'change' : 'changes'} to github</a>{:else}<button class="keep" onclick={waiting.again}>{waiting.count} {waiting.count === 1 ? 'change' : 'changes'} not saved. try again</button>{/if}{/if}
    </div>
  </div>
</dialog>
