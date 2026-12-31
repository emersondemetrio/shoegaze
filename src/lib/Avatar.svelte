<script>
  // You, painted like everything else here, in the colors that are on.
  import Icon from './Icon.svelte';
  import { cover } from './covers.js';
  import { account } from './account.svelte.js';
</script>

<span class="avatar"><canvas width="72" height="72" aria-hidden="true" {@attach cover('you ' + (account.token ? account.email : ''), true)}></canvas>{#if account.token}<b>{account.email[0]?.toUpperCase()}</b>{:else}<Icon name="person" />{/if}</span>
