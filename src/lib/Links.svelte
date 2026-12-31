<script>
  // Where a song or a band is (Sources), and where you can look for more (More). The same two everywhere. From links.js.
  // Each one opens in a new tab, and the ones for an app open the app. add: the admin can add a page.
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import { icons } from './icons.js';
  import { siteName } from './words.js';
  let { sources, more, add } = $props();
</script>

{#snippet chips(links)}{#each links as [site, url, searched] (url)}<a target={url.startsWith('intent:') ? undefined : '_blank'} rel="noopener" href={url} title={searched ? `Search ${siteName(site)}` : siteName(site)}><Icon name={site === 'google' ? 'find' : icons[site] ? site : 'site'} />{siteName(site)}</a>{/each}{/snippet}
{#if sources.length || add}<h3>Sources</h3><div class="chips">{@render chips(sources)}{#if add}<Button plain onclick={add}><Icon name="plus" />Add Link</Button>{/if}</div>{/if}
{#if more.length}<h3>More</h3><div class="chips">{@render chips(more)}</div>{/if}
