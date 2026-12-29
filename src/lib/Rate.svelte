<script>
  import Icon from './Icon.svelte';
  import { MOODS, moodsOf, toggleMood, gradeOf, setGrade } from './marks.svelte.js';
  let { player, flip } = $props();
  let box, song = $state.raw(null), all = $state(false); // all: opened from the player of a phone
  const grade = $derived(song ? gradeOf(song) : 0);
  export function open(s, more = false) { song = s; all = more; box.showModal(); }
  const give = (n) => { setGrade(song, n); box.close(); };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog id="rate" bind:this={box} aria-labelledby="rate-h" onclick={(e) => { if (e.target === box) box.close(); }}>
  {#if song}
    <h2 id="rate-h">{song.name}</h2>
    <p>{song.title}</p>
    <div id="rate-n">{#each { length: 10 }, i}<button aria-pressed={grade === i + 1} onclick={() => give(i + 1)}>{i + 1}</button>{/each}</div>
    {#if grade}<button id="rate-none" onclick={() => give(0)}>no grade</button>{/if}
    <div class="phone"><h3>how does it feel?</h3><div class="moods">{#each MOODS as m (m)}<button class={m} aria-pressed={moodsOf(song).includes(m)} onclick={() => toggleMood(song, m)}>{m}</button>{/each}</div>
      {#if all}<div id="rate-more">
        <button role="switch" aria-checked={player.similar} onclick={() => { flip('similar'); box.close(); }}><Icon name="rabbit" />play similar</button>
        <button role="switch" aria-checked={player.repeat} onclick={() => flip('repeat')}><Icon name="repeat" />repeat this song</button>
        {#if player.shuffle}<button role="switch" aria-checked={player.dice} onclick={() => flip('dice')}><Icon name="dice" />true random, ignore grades</button>{/if}
      </div>{/if}</div>
  {/if}
  <button id="rate-close" aria-label="Close" onclick={() => box.close()}><Icon name="close" /></button>
</dialog>
