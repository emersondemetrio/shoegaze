<script>
  // The top of the window, on every page: where to go, search, the colors, and you.
  import Round from '../lib/Round.svelte';
  import { tick, untrack } from 'svelte';
  import Icon from '../lib/Icon.svelte';
  import Colors from '../lib/Colors.svelte';
  import Avatar from '../lib/Avatar.svelte';
  import { account } from '../lib/account.svelte.js';
  let { at, query, find, who, leave, say } = $props(); // at: the open page. query: what is in the search field
  const PAGES = [['', 'home', 'home'], ['library', 'lib', 'playlists, bands, compilations'], ['art', 'art', 'shoegaze yourself'], ['about', 'info', 'about']];
  let down = $state(false), input = $state();
  let open = $state(false); // the search field. Closed, it is an icon
  const shown = $derived(open || at === 'search');
  export async function focus() { open = true; await tick(); input.focus(); input.select(); }
  // It closes when you leave it empty, or go to another page.
  const left = () => { if (!query) open = false; };
  $effect(() => { void at; if (at !== 'search') untrack(() => { if (document.activeElement !== input) open = false; }); });
  // Art lies on top of a page. A second click goes back to it.
  const close = (e, to) => { if (at === to && to === 'art') { e.preventDefault(); e.stopPropagation(); leave(); } };
</script>

<svelte:window onscroll={() => { down = scrollY > 40; }} />
<header class={['desk', { down }]}>
  <h1><a href="./">shoegaze</a></h1>
  <nav aria-label="Pages">{#each PAGES as [to, name, says] (to)}<Round icon={name} href={to || './'} title={says} aria-label={says} aria-current={at === to ? 'page' : undefined} onclick={(e) => close(e, to)} />{/each}</nav>
  {#if shown}<form role="search" onsubmit={(e) => { e.preventDefault(); input.blur(); }}><label><Icon name="find" /><input id="q" bind:this={input} type="search" autocomplete="off" spellcheck="false" placeholder="song, band or playlist" aria-label="Search" value={query} oninput={(e) => find(e.target.value)} onblur={left} onkeydown={(e) => { if (e.key === 'Escape') { find(''); input.blur(); open = false; if (at === 'search') history.back(); } }} /></label></form>
  {:else}<Round icon="find" id="search-open" title="search" aria-label="Search" onclick={focus} />{/if}
  <Colors {say} />
  <Round class="who" title={account.token ? 'your account' : 'sign in'} aria-label={account.token ? 'Your account' : 'Sign in'} onclick={who}><Avatar /></Round>
</header>
