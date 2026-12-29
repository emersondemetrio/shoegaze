<script>
  // The top of every page: a big name, what it is, and what you can do with it.
  let { name, sub, go, side, keep } = $props();
  // The sky behind it ends where this ends.
  const sky = (node) => {
    const o = new ResizeObserver(() => { document.documentElement.style.setProperty('--sky', `${node.offsetTop + node.offsetHeight}px`); });
    o.observe(node);
    return () => o.disconnect();
  };
</script>

<section id="top" aria-label={name} {@attach sky}>
  <div class="said">
    <h2 class={{ long: name.length > 12, longer: name.length > 24 }}>{name}</h2>
    <p>{@render sub?.()}</p>
    <div class="go">{@render go?.()}</div>
    {#if keep?.count}<a class="keep" target="_blank" rel="noopener" href={keep.url}>{keep.count} {keep.count === 1 ? 'change' : 'changes'} only in this browser. keep on github</a>{/if}
  </div>
  {@render side?.()}
</section>
