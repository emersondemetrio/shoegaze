<script>
  // The top of the phone, the same on every page but the player: you or the way back, the name, About, and the colors.
  import Round from '../lib/Round.svelte';
  import Colors from '../lib/Colors.svelte';
  import Avatar from '../lib/Avatar.svelte';
  import { account } from '../lib/account.svelte.js';
  let { back, who, say } = $props(); // back: only on a page that you opened from another one
</script>

<header class="pn">
  {#if back}<Round icon="back" aria-label="Back" onclick={back} />
  {:else}<Round class="who" aria-label={account.token ? 'Your Account' : 'Sign In'} onclick={who}><Avatar /></Round>{/if}
  <h1><a href="./">shoegaze<small>a record of records</small></a></h1>
  <Round class="about1" icon="info" href="about" aria-label="About" />
  <Colors {say} />
</header>
