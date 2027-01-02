<script>
  // The first page of the Yellow Book: what it is, how to read it, and the white rabbit, who opens it anywhere.
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import AmpSwitch from './AmpSwitch.svelte';
  let { count, whirr, follow, power } = $props(); // whirr: how many songs of theirs are here. follow(): a random page, with a random band. power.on: only the bands that play here
</script>

<h2>The Yellow Book</h2>
<p class="lead">Every shoegaze band we could find, from A to Z. {count.toLocaleString('en')} of them so far.</p>
<div class="guide3">
  <div class="call big"><b>Whirr</b><i></i><u>{whirr}</u></div>
  <p>This band is here. The number is how many songs, and the name opens its page.</p>
  <div class="call"><b>A Band We Don't Have</b><i></i><em>Find out</em></div>
  <p>We only know the name. It opens a search on Google.</p>
</div>
<Button plain class="ad dark" onclick={follow}><strong><Icon name="rabbit" />Follow the White Rabbit</strong></Button>
<label class="power"><AmpSwitch bind:on={power.on} label="Only Present" /><span>Only Present</span></label>
<p class="from1">Names from <a href="https://musicbrainz.org" target="_blank" rel="noopener">MusicBrainz</a></p>
