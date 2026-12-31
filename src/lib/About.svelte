<script>
  // What this is, and why. Emerson's words.
  import Top from './Top.svelte';
  import Icon from './Icon.svelte';
  let { count, bands, tofind } = $props();
</script>

<Top name="About">{#snippet sub()}All the shoegaze you ever needed.{/snippet}</Top>
<main class="body about">
  <section>
    <h3>lost songs</h3>
    <p>i hear a song in a compilation. i go look for it. it's nowhere.</p>
    <p><a href="s/a40feaa5bb">no friends</a>, by <a href="a/cr3db4">group therapy</a>. the only video i ever found is 39 minutes into a compilation. now it's here too.</p>
  </section>
  <section>
    <h3>a record of records</h3>
    <p>spotify keeps a song while somebody pays. youtube keeps it until somebody takes it down.</p>
    <p>i want to keep every song and every album i loved, forever. if one day i don't love it anymore, too bad. the records stay.</p>
  </section>
  <section>
    <h3>more of the band</h3>
    <p><a href="a/zt1cwr">life model</a> is on spotify. the old songs are only on bandcamp.</p>
    <p>loving small bands is hard work. so every band has a page, with every place i found them. {bands.toLocaleString('en')} <a href="bands">bands</a> so far.</p>
  </section>
  <section>
    <h3>underground</h3>
    <p>shoegaze is underground. underground doesn't mean unknown.</p>
    <p>if you look, you should find it. there should be places to look. this is one.</p>
  </section>
  <section>
    <h3>me</h3>
    <p>i'm emerson, from florianópolis, brazil. i play music, and i like to take a melody apart to see why it works.</p>
    <p>shoegaze is my favorite genre. shoegaze is repetition.</p>
    <div class="chips"><a target="_blank" rel="noopener" href="https://www.linkedin.com/feed/update/urn:li:activity:7543400073775353856/"><Icon name="site" />the post</a><a target="_blank" rel="noopener" href="https://emerson.run"><Icon name="site" />emerson.run</a><a target="_blank" rel="noopener" href="https://github.com/emersondemetrio/shoegaze.io"><Icon name="site" />the code</a></div>
  </section>
  <section>
    <h3>the rest</h3>
    <p>online since 28 december 2026. {count.toLocaleString('en')} <a href="all">songs</a> play. {#if tofind}{tofind} are still <a href="to-find">lost</a>. if you know where they are, tell me.{/if}</p>
    <p>the colors come from a sunset at the beach. a friend took the picture.</p>
  </section>
</main>
