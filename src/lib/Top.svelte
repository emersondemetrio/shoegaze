<script>
  // The top of every page: a big name, what it is, and what you can do with it.
  let { name, sub, go, side, keep } = $props();
  // The longest word has to fit on a phone. Asian letters are almost twice as wide.
  const word = $derived(Math.max(1, ...name.split(/[\s-]+/).map((w) => [...w].reduce((n, c) => n + (c > '\u2e80' ? 1.8 : /[MWmw@]/.test(c) ? 1.5 : /[ilIjtf.,'()!]/.test(c) ? 0.6 : 1), 0))));
  // The sky behind it ends where this ends.
  const sky = (node) => {
    const o = new ResizeObserver(() => { document.documentElement.style.setProperty('--sky', `${node.offsetTop + node.offsetHeight}px`); });
    o.observe(node);
    return () => o.disconnect();
  };
</script>

<section id="top" aria-label={name} {@attach sky}>
  <div class="said">
    <h2 style:--word={word} class={{ long: name.length > 12, longer: name.length > 24 }}>{name}</h2>
    <p>{@render sub?.()}</p>
    <div class="go">{@render go?.()}</div>
    {#if keep?.count}{#if keep.url}<a class="keep" target="_blank" rel="noopener" href={keep.url}>save {keep.count} {keep.count === 1 ? 'change' : 'changes'} to github</a>{:else}<button class="keep" onclick={keep.again}>{keep.count} {keep.count === 1 ? 'change' : 'changes'} not saved. try again</button>{/if}{/if}
  </div>
  {@render side?.()}
</section>
