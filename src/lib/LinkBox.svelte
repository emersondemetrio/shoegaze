<script>
  // A box that asks for one link. The parent says what happens with it.
  import Button from './Button.svelte';
  import Modal from './Modal.svelte';
  let { box = $bindable(), text = $bindable(''), name, wrong, says, hint, save, ...rest } = $props();
</script>

<Modal bind:box title={name || says} sub={name && says} {...rest}>
  {#if name}<form class="asks" onsubmit={save}>
    <input type="text" inputmode="url" bind:value={text} placeholder={hint} aria-label={says} />
    <p role="alert">{wrong}</p>
    <Button class="yes" type="submit">Save</Button>
  </form>{/if}
</Modal>
