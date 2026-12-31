<script>
  // A box that asks for one link. The parent says what happens with it.
  import Button from './Button.svelte';
  let { box = $bindable(), text = $bindable(''), name, wrong, says, hint, save, ...rest } = $props();
</script>

<dialog class="paste" bind:this={box} aria-label={says} {...rest}>
  {#if name}<form onsubmit={save}>
    <h2>{name}</h2>
    <input type="text" inputmode="url" bind:value={text} placeholder={hint} aria-label={says} />
    <p role="alert">{wrong}</p>
    <div><Button type="button" onclick={() => box.close()}>cancel</Button><Button type="submit">save</Button></div>
  </form>{/if}
</dialog>
