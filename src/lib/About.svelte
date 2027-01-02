<script>
  // What this is, and why, as Emerson tells it.
  import Top from './Top.svelte';
  import Icon from './Icon.svelte';
  let { count, tofind } = $props();
</script>

<Top name="About">{#snippet sub()}A record of records. All the shoegaze you ever needed.{/snippet}</Top>
<main class="body about">
  <p class="book2"><a class="door" href="book"><i></i>The Yellow Book</a></p>
  <section>
    <h3>Why I Made This</h3>
    <p>I listen to a lot of long shoegaze compilations. I hear a song I love, I go looking for it, and many times the compilation is the only place that has it.</p>
    <p>Take <a href="s/a40feaa5bb">No Friends</a> by <a href="a/cr3db4">Group Therapy</a>. The only video I found starts 39 minutes into a compilation. Now it has its own page here.</p>
  </section>
  <section>
    <h3>Keeping the Songs</h3>
    <p>I don't trust Spotify or YouTube to keep these songs for me. On Spotify, somebody has to keep paying. On YouTube, one copyright claim is enough to take a song down.</p>
    <p>So this is my own record of every song and album I loved. If a video disappears, the song, the band and the album are still written down here. And if I stop loving shoegaze one day, too bad. The records stay.</p>
    <p>It is also a record of my time with them. Some songs and bands have my story on their page, like <a href="a/t6gbk1">Whirr</a>.</p>
  </section>
  <section>
    <h3>Finding More</h3>
    <p>When I love a song, I want to hear the rest of the band. With small bands that's hard. <a href="a/zt1cwr">Life Model</a> is on Spotify, but their old songs are only on Bandcamp.</p>
    <p>That's why every <a href="bands">band</a> here has a page, with the links I've found so far.</p>
  </section>
  <section>
    <h3>Underground</h3>
    <p>Shoegaze is underground. Underground doesn't mean unknown. If you go looking for this music, you should be able to find it, and I want this to be one of the places where you do.</p>
  </section>
  <section>
    <h3>Me</h3>
    <p>I'm Emerson, from Florianópolis, Brazil. I build software and I play music. Shoegaze is my favorite genre, so I built this.</p>
    <div class="chips"><a target="_blank" rel="noopener" href="https://www.linkedin.com/feed/update/urn:li:activity:7543400073775353856/"><Icon name="site" />LinkedIn Post</a><a target="_blank" rel="noopener" href="https://emerson.run"><Icon name="site" />emerson.run</a><a target="_blank" rel="noopener" href="https://github.com/emersondemetrio/shoegaze.io"><Icon name="site" />GitHub</a></div>
  </section>
  <section>
    <h3>The Site</h3>
    <p>Online since December 28, 2026, with {count.toLocaleString('en')} <a href="all">songs</a> you can play. {#if tofind}Another {tofind} still <a href="to-find">need a link</a>. If you know where to find one, tell me.{/if}</p>
    <p>It changes almost every hour. The <a href="changelog">Changelog</a> has all of it, since day 0.</p>
    <p>The colors come from a photo a friend took of a sunset at the beach.</p>
  </section>
</main>
