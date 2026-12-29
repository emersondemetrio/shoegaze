<script>
  // Connects this browser, and shows the code for the next one. It is at #sync, and nothing links to it.
  import qrcode from 'qrcode-generator';
  import Top from './Top.svelte';
  import { sync, SERVER, claim, connect, leave, keyLink } from './sync.svelte.js';
  let { given } = $props(); // given: a key from the link
  let copied = $state(false), busy = $state(false);
  const run = async (what) => { busy = true; await what(); busy = false; };
  // svelte-ignore state_referenced_locally
  if (given) {
    // The key does not stay in the address or the history.
    history.replaceState(null, '', '#sync');
    run(() => connect(given));
  }
  const code = $derived.by(() => { if (!sync.key) return ''; const q = qrcode(0, 'M'); q.addData(keyLink()); q.make(); return q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); });
  const copy = async () => { await navigator.clipboard.writeText(keyLink()); copied = true; };
</script>

<Top name="Sync plays">
  {#snippet sub()}{#if !SERVER}not set up yet{:else if sync.wrong}{sync.wrong}{:else if sync.at}this device is connected{:else if busy}connecting{:else if sync.key}not connected yet{:else}count plays from all your devices together{/if}{/snippet}
  {#snippet go()}{#if SERVER}{#if sync.key}<button onclick={copy}>{copied ? 'copied' : 'copy link'}</button><button onclick={leave}>disconnect</button>{:else}<button class="p" disabled={busy} onclick={() => run(claim)}>connect</button>{/if}{/if}{/snippet}
</Top>
{#if code}<main class="body"><h3>add another device</h3><p>scan this with its camera, or open the link there. keep it private, it is your key</p><div class="code">{@html code}</div></main>{/if}
