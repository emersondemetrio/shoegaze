<script>
  // You, painted like everything else here, in the colors that are on. name: somebody else, or you on your page.
  import Icon from './Icon.svelte';
  import { cover } from './covers.js';
  import { account } from './account.svelte.js';
  let { name = '' } = $props();
  const who = $derived(name || account.name || (account.token ? account.email : ''));
</script>

<span class="avatar"><canvas width="72" height="72" aria-hidden="true" {@attach cover('you ' + who, true)}></canvas>{#if who}<b>{who[0].toUpperCase()}</b>{:else}<Icon name="person" />{/if}</span>
