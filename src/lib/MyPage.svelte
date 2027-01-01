<script>
  // Your page (/@name), on your account: its name, what is on it, and the way to share it.
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  import { account, saveMe } from './account.svelte.js';
  import { openLists, setOpen } from './lists.svelte.js';
  import { share } from './share.js';
  let { player } = $props();
  let editing = $state(false), busy = $state(false), wrong = $state('');
  const at = $derived('@' + account.name);
  async function send(name) { busy = true; wrong = await saveMe({ name }); busy = false; if (!wrong) editing = false; }
  const stars = async () => { wrong = await saveMe({ stars: !account.stars }); };
</script>

{#snippet lock(name, open, flip)}<Button plain class="sync" role="switch" aria-checked={open} onclick={flip}><Round as="i" lamp="cool" on={open} icon={open ? 'unlock' : 'lock'} /><span>{name}<small>{open ? 'On your page.' : account.admin ? 'Not on your page.' : 'Only you.'}</small></span></Button>{/snippet}

<h3>Your Page</h3>
{#if !account.name || editing}
  <form class="handle" onsubmit={(e) => { e.preventDefault(); send(new FormData(e.target).get('name')); }}>
    <label><span>shoegaze.io/@</span><input name="name" aria-label="The Name of Your Page" value={account.name} autocomplete="off" autocapitalize="none" spellcheck="false" minlength="3" maxlength="20" pattern="@?[A-Za-z0-9][A-Za-z0-9_\-]*[A-Za-z0-9]" title="3 to 20 letters and numbers" required /></label>
    <Round fill type="submit" icon="check" aria-label="Save" disabled={busy} />
  </form>
  <p class="why">{account.name ? 'A new name is a new link. The old one stops working.' : 'Pick a name, and you have a page to share. It shows only what you open.'}</p>
  {#if editing}<div class="chips"><Button onclick={() => { editing = false; wrong = ''; }}>Keep It</Button><Button disabled={busy} onclick={() => send('')}>Take My Page Down</Button></div>{/if}
{:else}
  <div class="mypage"><a href={at}>shoegaze.io/{at}</a><Round icon="share" title="Share" aria-label="Share Your Page" onclick={() => share(at, at, (...x) => player.say(...x))} /><Round icon="edit" title="Change the Name" aria-label="Change the Name" onclick={() => { editing = true; }} /></div>
  {#if account.admin}<p class="why">The site keeps all of them. Here you choose what is on your own page.</p>{/if}
  <div class="locks">{@render lock('Favorites', account.stars, stars)}{#each openLists().filter((p) => !p.mix) as p (p.n)}{@render lock(p.name, !!p.open, () => setOpen(p, !p.open))}{/each}</div>
{/if}
{#if wrong}<p class="tell" role="alert">{wrong}</p>{/if}
