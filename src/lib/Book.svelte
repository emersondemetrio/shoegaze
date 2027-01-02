<script module>
  // The way back from a band leads to the page that was open.
  let open = '', back = 0;
  const power = $state({ on: false }); // the switch on the first page: only the bands that play here. It stays on when somebody visits a band
  addEventListener('popstate', () => { back = Date.now(); });
</script>
<script>
  // The Yellow Book. Nothing in it plays: a tap on a band opens its page. A band that has nothing here yet is looked for on Google. The number is how many songs it has here.
  import { onMount, untrack } from 'svelte';
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  import { wall } from './wall.svelte.js';
  import BookIntro from './BookIntro.svelte';
  import { LETTERS, askWorld, bookLink, lastWords, letterAt, letterOf, listings, pagesOf } from './book.js';
  import { here, rename } from './road.js';
  import './book.css';
  let { bands, missing, phone = false, letter } = $props(); // letter: where it opens. Without one, at the first page, the i
  const INDEX = '(index)', index = { intro: true, columns: [], first: { by: INDEX } };

  // The size of the window when the book was opened. A phone's address bar that slides away turns no pages.
  const look = () => [innerWidth, innerHeight];
  let size = $state.raw(untrack(look));
  const sized = () => { if (innerWidth !== size[0] || (!phone && innerHeight !== size[1])) size = look(); };
  const two = $derived(!phone && size[0] >= 1080), columns = $derived(phone ? 1 : two ? 3 : size[0] >= 860 ? 4 : 3);
  const rows = $derived(phone ? Math.max(13, Math.min(26, Math.floor((size[1] - 316) / 28))) : Math.max(20, Math.min(34, Math.floor((size[1] - 318) / 22))));
  let scene = $state.raw([]);
  const every = $derived(listings(bands, missing, scene)), all = $derived(power.on ? every.filter((x) => x.href) : every);
  const ads = $derived(Object.fromEntries(all.filter((x) => wall.stories[`b/${x.by}`]).map((x) => [x.by, { big: x.name, text: lastWords(wall.stories[`b/${x.by}`].text), small: 'Liner notes inside', href: x.href, said: true }])));
  const pages = $derived([index, ...pagesOf(all, ads, rows, columns)]);
  let marked = $state.raw(''), top = $state.raw(untrack(() => (letter ? '' : INDEX))), way = $state(1);
  const holds = (p, by) => (p.intro ? by === INDEX : p.columns.some((c) => c.some((b) => b.x?.by === by)));
  const step = $derived(two ? 2 : 1), at = $derived.by(() => { const i = Math.max(0, pages.findIndex((p) => holds(p, top))); return i - (i % step); });
  const shown = $derived(pages.slice(at, at + step)), last = $derived(Math.floor((pages.length - 1) / step) * step);
  const letters = $derived(new Set(shown.flatMap((p) => p.columns.flat()).filter((b) => b.x).map((b) => letterOf(b.x.key))));
  onMount(async () => {
    const late = new Promise((r) => { setTimeout(r, 2500, null); }), asked = askWorld(), some = await Promise.race([asked, late]);
    await new Promise((r) => { setTimeout(r); }); // the page is here before the browser has told everybody about the way back
    const before = Date.now() - back < 3000 && all.find((x) => x.by === open), was = before && letterOf(before.key) === letter ? open : '';
    if (some) scene = some; else asked.then((x) => { scene = x; });
    if (!top) to(was || firstOf(letter), 1);
  });
  // The address follows the letter. Turning pages leaves no steps behind, so back leads out of the book.
  // Only the white rabbit leaves one, so back leads to him again.
  const addressOf = (by) => (by === INDEX ? 'book' : bookLink(letterOf(all.find((x) => x.by === by)?.key || ''))), firstOf = (l) => (all.find((x) => letterOf(x.key) === l) || all[0]).by;
  function to(by, dir, step_ = false) { way = dir; top = open = by; const at = addressOf(by); if (/^book(\/|$)/.test(here()) && here() !== at) rename(at, !step_); }
  function follow() { const x = all[Math.floor(Math.random() * all.length)]; marked = x.by; to(x.by, 1, true); scrollTo({ top: 0 }); }
  // The way back and links change the address while the book stays open.
  function travel() { const at = here(); if (at === 'book') { if (top !== INDEX) { way = -1; top = INDEX; } } else if (/^book\//.test(at) && at !== addressOf(top)) { way = 1; top = open = firstOf(letterAt(at)); } }
  const turn = (dir) => { const i = at + dir * step; if (i >= 0 && i <= last) { to(pages[i].first.by, dir); scrollTo({ top: 0, behavior: 'smooth' }); } };
  const jump = (l) => { const x = all.find((b) => letterOf(b.key) === l); if (x) to(x.by, LETTERS.indexOf(l) < LETTERS.indexOf([...letters][0]) ? -1 : 1); };
  let x0 = 0, y0 = 0;
  const swipe = { ontouchstart: (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, ontouchend: (e) => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 60 && Math.abs(d) > 2 * Math.abs(e.changedTouches[0].clientY - y0)) turn(d < 0 ? 1 : -1); } };
</script>

<svelte:window onresize={sized} ontravel={travel} />

{#snippet face(x)}<b>{x.name}</b><i></i>{#if x.href}<u>{x.many}</u>{:else}<em>Find out</em>{/if}{/snippet}
{#snippet ad(x)}{#if x.small && !x.said}<small>{x.small}</small>{/if}<strong>{x.big}</strong><span>{x.said ? `“${x.text}”` : x.text}</span>{#if x.said}<small>{x.small}</small>{/if}{/snippet}

{#if !shown[0]?.intro}<h2 class="sr">The Yellow Book</h2>{/if}
{#if top}<div class={['ybook', { spread: two, phone }]} style:--rows={rows}>
  {#key at + (shown[0]?.intro ? '' : ' ' + pages.length)}
    <div class={['leaf', way > 0 ? 'on' : 'back']} {...swipe}>
      {#each shown as p, i (at + i)}
        {#if p.intro}<section class="first" aria-label="Index"><BookIntro {power} count={every.length} whirr={bands.find((a) => a.name === 'Whirr')?.songs.length ?? 17} {follow} /></section>
        {:else}<section aria-label="Page {at + i}">
          <header><strong>{p.first.name} – {p.last.name}</strong><span>{at + i}</span></header>
          <div class="cols" style:--cols={columns}>{#each p.columns as c, n (n)}<div>
            {#each c as b, k (k)}
              {#if b.kind === 'head'}<h3>{b.letter}</h3>
              {:else if b.kind === 'ad'}{#if b.href}<a class={['ad', { dark: b.dark, thick: b.thick }]} href={b.href}>{@render ad(b)}</a>{:else}<div class="ad">{@render ad(b)}</div>{/if}
              {:else if b.kind === 'note'}<p class="hand">{b.text}</p>
              {:else}{@const x = b.x}<div class={['call', { big: x.many > 3, pen: b.pen, marked: x.by === marked }]}>
                {#if x.href}<a href={x.href}>{@render face(x)}</a>{:else}<a href={x.out} target="_blank" rel="noopener" title="Look for {x.name} on Google">{@render face(x)}</a>{/if}
                {#if b.pen}<svg viewBox="0 0 260 70" preserveAspectRatio="none" aria-hidden="true"><path d="M38.6 20.1Q55.2 16.1 66.6 14.7Q78.0 13.3 91.2 12.5Q104.5 11.7 118.4 11.8Q132.3 11.9 145.4 12.7Q158.5 13.5 170.3 14.8Q182.1 16.1 193.1 17.6Q204.0 19.1 212.6 21.1Q221.2 23.2 228.3 25.5Q235.3 27.8 240.1 30.4Q244.8 33.1 244.6 35.9Q244.3 38.7 240.6 41.4Q236.8 44.1 228.7 46.4Q220.6 48.8 210.2 50.6Q199.9 52.5 187.8 53.8Q175.7 55.0 163.1 56.0Q150.6 57.0 137.2 57.5Q123.8 58.0 110.0 57.9Q96.2 57.8 82.6 57.1Q69.1 56.4 57.2 55.0Q45.3 53.5 36.7 51.4Q28.2 49.3 22.4 46.9Q16.6 44.5 15.1 41.9Q13.6 39.3 15.3 36.7Q16.9 34.2 21.0 31.7Q25.0 29.3 30.5 26.9Q35.9 24.5 44.8 22.4Q53.8 20.3 65.0 18.6Q76.2 16.8 89.8 15.7Q103.3 14.6 117.9 14.3Q132.5 14.1 146.7 14.5Q160.9 15.0 173.3 16.2Q185.7 17.4 196.5 18.9Q207.4 20.4 215.9 22.3Q224.3 24.2 231.5 26.3Q238.6 28.4 242.8 30.8Q247.0 33.2 247.1 35.8Q247.1 38.4 243.8 40.9Q240.4 43.4 233.0 45.6Q225.5 47.9 215.2 49.7Q204.8 51.5 191.8 52.5Q178.7 53.6 165.1 54.2Q151.6 54.8 137.6 54.8Q123.7 54.9 109.6 54.5Q95.6 54.2 81.9 53.3Q68.2 52.4 55.7 50.9Q43.2 49.3 33.1 47.2Q23.0 45.1 16.8 42.5Q10.5 40.0 8.2 37.2Q5.9 34.4 7.9 31.7Q9.9 29.0 14.4 26.4Q19.0 23.9 26.2 21.6Q33.3 19.4 42.5 17.3Q51.7 15.3 63.5 13.8Q75.2 12.2 89.0 11.2" /></svg>{/if}
              </div>{/if}
            {/each}
          </div>{/each}</div>
        </section>{/if}
      {/each}
    </div>
  {/key}
  <nav aria-label="Letters"><a class={['index', { here: shown[0]?.intro }]} href="book" title="Index" aria-label="Index">i</a>{#each LETTERS as l (l)}<Button plain class={{ here: letters.has(l) }} aria-current={letters.has(l) ? 'page' : undefined} onclick={() => jump(l)}>{l}</Button>{/each}</nav>
  <Round class="before" icon="back" aria-label="Page Before" title="Page Before" disabled={at === 0} onclick={() => turn(-1)} />
  <Round class="after" icon="back" aria-label="Next Page" title="Next Page" disabled={at >= last} onclick={() => turn(1)} />
</div>{/if}
