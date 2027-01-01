<script>
  // The one page of the site. It gets every view as a snippet and shows the one the address asks for:
  //   <View {read} {player}>{#snippet song(page)}...{/snippet} {#snippet band(page)}...{/snippet} ...</View>
  // It also keeps the page and the music together, so no view has to think about that.
  import { tick, untrack } from 'svelte';
  import { bandLink, songLink } from './catalog.js';
  import { ROOT, go, here, rename } from './road.js';
  let { read, player, page = $bindable(), ...views } = $props(); // read: turns an address into a page { kind, at, ... }

  // Views about music, and where the music is on such a view. Views that are not here are about no song, so they stay.
  const SOURCE = {
    song: () => songLink(player.song),
    band: () => bandLink(player.song),
    list: () => (player.list ? player.list.n : 'all'),
  };
  const sourceOf = (p) => (player.song && SOURCE[p.kind] ? SOURCE[p.kind]() : null);
  // These lie on top of a page, and close back to it.
  const over = (p) => p.kind === 'records' || p.kind === 'art';

  let base = page;      // the page itself, also while something lies on top
  let together = false; // it shows what plays
  let driven = false;   // the music opened it, not you
  let clicked = false;  // on a link, so the page starts at its top
  let asked = 0, busy = Date.now(); // when you last chose a song, and when you last touched the page. Opening it counts: a link to a song stays on that song, also when another device plays
  let aim = $state.raw(null); // the song a list has to show
  const places = new Map();

  // Call this when somebody picks another song: then the page always goes there.
  export const choose = () => { asked = Date.now(); };
  export const leave = () => go(base.at);
  export async function open(music) {
    const next = read(here()), y = clicked ? 0 : places.get(next.at) || 0;
    clicked = false;
    if (!over(next)) {
      if (music !== true && next.at !== base.at) { driven = false; aim = null; }
      base = next; together = sourceOf(next) === next.at;
    }
    page = next;
    await tick();
    scrollTo(0, y);
  }

  // The page never scrolls to the song, and play on a page never leaves it.
  // While you look around, the page waits. It comes along when you choose a song, or with the next one after 20 seconds without a touch.
  async function comeAlong() {
    const at = sourceOf(base), chose = Date.now() - asked < 1500, alone = Date.now() - busy;
    if (document.querySelector('.story textarea')) return; // somebody is writing here
    if (at === null || !(together || chose || alone > 20000)) return;
    together = true;
    if (over(page)) { if (at !== base.at) base = read(at); return; }
    if (at !== base.at) {
      // One step back leads to the page you opened yourself, however many songs went by.
      rename(at, driven);
      driven = clicked = true;
      aim = player.song;
      await open(true);
    }
  }
  let song = null, list;
  $effect(() => {
    const now = player.song, from = player.list, kept = player.kept;
    untrack(() => {
      if (!now || kept || (now === song && from === list)) return;
      song = now; list = from; comeAlong();
    });
  });

  history.scrollRestoration = 'manual';
  open();
  const touch = (e) => { if (!e.target.closest?.('#bar,#foot')) busy = Date.now(); };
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

<svelte:window ontravel={() => open()} onclick={link} onscroll={() => { places.set(page.at, scrollY); }} onpointerdown={touch} onkeydown={touch} onwheel={touch} ontouchmove={touch} />

<!-- A keyed list of one: a view that goes away keeps its own page until it is gone. -->
{#each [page] as p (p.at)}
  {#if over(p)}{@render views[p.kind](p)}
  {:else}<div id="page">{@render views[p.kind](p, aim)}</div>{/if}
{/each}
