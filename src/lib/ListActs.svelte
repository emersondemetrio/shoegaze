<script>
  // What you can do with a playlist besides its songs: open it for everybody, and share it. It stands next to play on its page, on the phone and on a computer.
  import Round from './Round.svelte';
  import { account } from './account.svelte.js';
  import { setOpen } from './lists.svelte.js';
  import { share } from './share.js';
  import { go } from './road.js';
  let { list, player } = $props();
  const open = $derived(!!list.open), path = $derived(list.here && !list.site ? `@${account.name}/${list.n}` : list.n), id = $derived(list.by && list.by === account.name ? list.n.split('/')[1] : '');
  function flip() {
    // It goes on your page, so there has to be one.
    if (!open && !account.name) { player.say('First, a name for your page.'); go('account'); return; }
    setOpen(list, !open); player.say(list.site ? (open ? 'Not on your page anymore. It stays on the site.' : 'On your page now.') : open ? 'Only you see it now.' : 'Everybody can hear it now.');
  }
</script>

{#if list.here}<Round icon={open ? 'unlock' : 'lock'} lamp="cool" on={open} title={open ? 'On Your Page' : 'Not on Your Page'} aria-label={open ? 'On Your Page. Take It Off' : 'Put It on Your Page'} aria-pressed={open} onclick={flip} />{/if}
{#if list.by || (list.here && (list.site || (open && account.name)))}<Round icon="share" title="Share" aria-label="Share This Playlist" onclick={() => share(list.name, path, (...x) => player.say(...x))} />{/if}
{#if id && id !== 'favorites'}<Round icon="edit" title="Edit" aria-label="Edit" href={id} />{/if}
