<script module>
  let count = 0;
</script>
<script>
  // The ring around a round button while a song loads: a whole circle, 360 degrees, with the same center as the button.
  // Its two colors turn, so it is seen to move. It is drawn as a circle, so no browser can bend it. --gap (in the css) is the space between the two.
  const id = `ring-${count++}`;
</script>

<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><linearGradient {id}><stop offset=".1" stop-color="var(--glow)" /><stop offset=".9" stop-color="var(--teal)" /></linearGradient><circle cx="50" cy="50" r="48" stroke="url(#{id})" /></svg>
