<script>
  // The top of the window, on every page: where to go, search, the colors, and you.
  import Icon from '../lib/Icon.svelte';
  import Colors from '../lib/Colors.svelte';
  import Avatar from '../lib/Avatar.svelte';
  import { account } from '../lib/account.svelte.js';
  let { at, query, find, who, leave, say } = $props(); // at: the open page. query: what is in the search field
  const PAGES = [['', 'home', 'home'], ['library', 'lib', 'playlists, bands, compilations'], ['art', 'art', 'shoegaze yourself']];
  let down = $state(false), input = $state();
  export const focus = () => input.focus();
  // Art lies on top of a page. A second click goes back to it.
  const close = (e, to) => { if (at === to && to === 'art') { e.preventDefault(); e.stopPropagation(); leave(); } };
</script>

<svelte:window onscroll={() => { down = scrollY > 40; }} />
<header class={['desk', { down }]}>
  <h1><a href="#">shoegaze</a></h1>
  <nav aria-label="Pages">{#each PAGES as [to, name, says] (to)}<a class="i" href="#{to}" title={says} aria-label={says} aria-current={at === to ? 'page' : undefined} onclick={(e) => close(e, to)}><Icon {name} /></a>{/each}</nav>
  <form role="search" onsubmit={(e) => { e.preventDefault(); input.blur(); }}><label><Icon name="find" /><input id="q" bind:this={input} type="search" autocomplete="off" spellcheck="false" placeholder="song, band or playlist" aria-label="Search" value={query} oninput={(e) => find(e.target.value)} /></label></form>
  <Colors {say} />
  <button class="who" title={account.token ? 'your account' : 'sign in'} aria-label={account.token ? 'Your account' : 'Sign in'} onclick={who}><Avatar /></button>
</header>
