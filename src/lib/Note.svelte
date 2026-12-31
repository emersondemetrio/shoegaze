<script>
  // What just happened, over the player. sent: something you can take back. The line under it shows how long you still can.
  import Button from './Button.svelte';
  import Cover from './Cover.svelte';
  let { sent, undo, text } = $props();
</script>

{#if sent}{#key sent}<div id="note" class="sent" role="status" style:--long="{sent.seconds}s">
  {#if sent.song}<Cover class="glow" song={sent.song} /><span class="c"><Cover song={sent.song} /></span>{/if}
  <span class="n"><b>{sent.song?.title ?? sent.text}</b>{#if sent.said}<small>{sent.said}</small>{/if}</span>
  <Button onclick={undo}>Undo</Button><u></u>
</div>{/key}{:else if text}<p id="note" role="status">{text}</p>{/if}
