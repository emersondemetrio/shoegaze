<script>
  // The grade of a song as one big knob, 1 to 10. Turn it, tap a number, or use the arrow keys. It is saved when you let go.
  import Dial from './Dial.svelte';
  import Button from './Button.svelte';
  import { gradeOf, gradeShown, setGrade } from './marks.svelte.js';
  let { song, done } = $props();
  let held = $state(0);
  const now = $derived(held || gradeShown(song));
  const spot = (i) => { const a = (135 + 30 * i) * Math.PI / 180; return `left:${50 + Math.cos(a) * 43}%;top:${50 + Math.sin(a) * 43}%`; };
  function turn(e) {
    const b = e.currentTarget.getBoundingClientRect();
    let a = Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI - 135;
    while (a < -45) a += 360;
    held = 1 + Math.round(Math.max(0, Math.min(270, a)) / 30);
  }
  const give = (n) => { if (n && n !== gradeOf(song)) setGrade(song, n); };
  const let_go = () => { const n = held; held = 0; give(n); };
  function key(e) {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!by) return;
    e.preventDefault(); give(Math.max(1, Math.min(10, now + by)));
  }
</script>

<div class="grader">
  <div class="big" role="slider" tabindex="0" aria-label="Grade" aria-valuemin="1" aria-valuemax="10" aria-valuenow={now || undefined} aria-valuetext={now ? `${now} of 10` : 'No grade'}
    onpointerdown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); turn(e); }} onpointermove={(e) => { if (held) turn(e); }} onpointerup={let_go} onpointercancel={() => { held = 0; }} onkeydown={key}>
    <Dial steps={10} at={Math.max(0, now - 1)} on={now > 0} />
    {#each { length: 10 }, i}<b class={{ on: now === i + 1 }} style={spot(i)}>{i + 1}</b>{/each}
  </div>
  <div class="two1">{#if gradeOf(song)}<Button onclick={() => setGrade(song, 0)}>No Grade</Button>{/if}<Button class="yes" onclick={done}>Done</Button></div>
</div>
