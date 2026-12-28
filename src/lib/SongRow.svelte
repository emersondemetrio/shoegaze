<script>
  import Marks from './Marks.svelte';
  let { song, number, current, off, pick, rate } = $props();
</script>

<div class="row">
  <button class={["pick", { off }]} aria-current={current || undefined} onclick={() => pick(song)}>
    {#if number}<i>{number}</i>{/if}
    <div>{song.name}<small>{song.title}</small></div>
  </button>
  <Marks {song} {rate} />
</div>
