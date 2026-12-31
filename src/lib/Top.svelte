<script>
  // The top of every page: a big name, what it is, and what you can do with it.
  import Button from './Button.svelte';
  let { name, href, before, sub, go, side, keep } = $props(); // href: where the name leads
  // The longest word has to fit on a phone. Asian letters are almost twice as wide.
  const word = $derived(Math.max(1, ...name.split(/[\s-]+/).map((w) => [...w].reduce((n, c) => n + (c > '\u2e80' ? 1.8 : /[MWmw@]/.test(c) ? 1.5 : /[ilIjtf.,'()!]/.test(c) ? 0.6 : 1), 0))));
  // The sky behind it ends where this ends.
  const sky = (node) => {
    const o = new ResizeObserver(() => { document.documentElement.style.setProperty('--sky', `${node.offsetTop + node.offsetHeight}px`); });
    o.observe(node);
    return () => o.disconnect();
  };
  // On a computer the name gets smaller until it takes two lines at most and no word is cut.
  const fit = (node) => {
    void name;
    const look = () => {
      node.style.fontSize = '';
      if (innerWidth <= 600) return;
      let size = parseFloat(getComputedStyle(node).fontSize);
      while (size > 26 && (node.scrollWidth > node.clientWidth + 1 || node.offsetHeight > size * 2.25)) node.style.fontSize = `${size -= 4}px`;
    };
    let width = 0;
    const o = new ResizeObserver(() => { const w = node.parentNode.clientWidth; if (w !== width) { width = w; look(); } });
    look(); o.observe(node.parentNode);
    return () => o.disconnect();
  };
</script>

<section id="top" class={{ sided: side }} aria-label={name} {@attach sky}>
  <div class="said">
    {#if before}<p class="before">{@render before()}</p>{/if}
    <h2 style:--word={word} class={{ long: name.length > 12, longer: name.length > 24 }} {@attach fit}>{#if href}<a {href}>{name}</a>{:else}{name}{/if}</h2>
    {#if sub}<p>{@render sub()}</p>{/if}
    <div class="go">{@render go?.()}</div>
    {#if keep?.count}{#if keep.url}<a class="keep" target="_blank" rel="noopener" href={keep.url}>Save {keep.count} {keep.count === 1 ? 'Change' : 'Changes'} to GitHub</a>{:else}<Button plain class="keep" onclick={keep.again}>{keep.count} {keep.count === 1 ? 'change' : 'changes'} not saved. Try again.</Button>{/if}{/if}
  </div>
  {@render side?.()}
</section>
