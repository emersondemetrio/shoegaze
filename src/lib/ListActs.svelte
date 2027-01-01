<script>
  // What you can do with a playlist besides its songs: open it for everybody, and share it. It stands next to play on its page, on the phone and on a computer.
  import Round from './Round.svelte';
  import { account } from './account.svelte.js';
  import { setOpen } from './lists.svelte.js';
  import { share } from './share.js';
  import { go } from './road.js';
  let { list, player } = $props();
  const open = $derived(!!list.open), path = $derived(list.mine ? `@${account.name}/${list.n}` : list.n);
  function flip() {
    // It goes on your page, so there has to be one.
    if (!open && !account.name) { player.say('First, a name for your page.'); go('account'); return; }
    setOpen(list, !open); player.say(open ? 'Only you see it now.' : 'Everybody can hear it now.');
  }
</script>

{#if list.mine}<Round icon={open ? 'unlock' : 'lock'} lamp="cool" on={open} title={open ? 'Public' : 'Private'} aria-label={open ? 'Public. Make It Private' : 'Private. Make It Public'} aria-pressed={open} onclick={flip} />{/if}
{#if list.by || (list.here && (!list.mine || (open && account.name)))}<Round icon="share" title="Share" aria-label="Share This Playlist" onclick={() => share(list.name, path, (...x) => player.say(...x))} />{/if}
