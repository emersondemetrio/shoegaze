<script>
  // The one page of the site. It gets every view as a snippet and shows the one the address asks for:
  //   <View {read}>{#snippet song(page)}...{/snippet} {#snippet band(page)}...{/snippet} ...</View>
  // The music never moves the page. Only a link or the back button does.
  import { tick } from 'svelte';
  import { ROOT, go, here } from './road.js';
  let { read, page = $bindable(), ...views } = $props(); // read: turns an address into a page { kind, at, ... }

  // These lie on top of a page, and close back to it.
  const over = (p) => p.kind === 'records' || p.kind === 'art';

  let base = page;      // the page itself, also while something lies on top
  let clicked = false;  // on a link, so the page starts at its top
  const places = new Map();

  export const leave = () => go(base.at);
  export async function open() {
    const next = read(here()), y = clicked ? 0 : places.get(next.at) || 0;
    clicked = false;
    if (!over(next)) base = next;
    page = next;
    await tick();
    scrollTo(0, y);
  }

  history.scrollRestoration = 'manual';
  open();
  function link(e) {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.origin !== location.origin || !a.pathname.startsWith(ROOT)) return;
    e.preventDefault();
    const to = decodeURIComponent(a.pathname.slice(ROOT.length));
    // A link to the page you are on goes to its top.
    if (to === here()) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
    clicked = true;
    go(to);
  }
</script>

<svelte:window ontravel={() => open()} onclick={link} onscroll={() => { places.set(page.at, scrollY); }} />

<!-- A keyed list of one: a view that goes away keeps its own page until it is gone. -->
{#each [page] as p (p.at)}
  {#if over(p)}{@render views[p.kind](p)}
  {:else}<div id="page">{@render views[p.kind](p)}</div>{/if}
{/each}
