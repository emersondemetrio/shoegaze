<script>
  // One thing you can do with a song: <Act what="star" {song} {rate} />. Icon, label, whether it is on, and what a click does are only written here.
  import Icon from './Icon.svelte';
  import Round from './Round.svelte';
  import { loved, gradeOf, moodsOf, renegade, toggleStar } from './marks.svelte.js';
  import { me } from './wall.svelte.js';
  let { what, song, rate, of = '', on, class: look, ...rest } = $props(); // rate(song, what) opens the rest. of: said after the label. on: for similar, which is about the player
  const ACTS = {
    star: () => ({ on: loved(song), icon: loved(song) ? 'starred' : 'star', says: 'Favorite', click: () => toggleStar(song) }),
    add: () => ({ icon: 'addto', says: 'Add to playlist' }),
    grade: () => ({ on: gradeOf(song), icon: 'rank', says: gradeOf(song) ? `Grade ${gradeOf(song)} of 10` : 'Grade' }),
    mood: () => ({ on: me.who !== 'guest' && moodsOf(song).length > 0, icon: 'mood', dot: true, says: 'Mood' }),
    nope: () => ({ on: renegade(song), icon: renegade(song) ? 'noped' : 'nope', says: renegade(song) ? 'Remove from Renegade Shoegaze' : 'Thumbs down' }),
    similar: () => ({ on, dot: true, icon: 'rabbit', says: 'Play similar', title: 'play similar songs' }),
    queue: () => ({ icon: 'queue', says: 'What comes next' }),
    song: () => ({ icon: 'more', says: 'More' }),
  };
  const act = $derived(ACTS[what]());
</script>

<Round class={[look, what]} icon={act.icon} on={!!act.on} dot={act.dot} title={act.title || act.says[0].toLowerCase() + act.says.slice(1)} aria-label={of ? `${act.says}${what === 'song' ? ' for' : ':'} ${of}` : act.says} aria-pressed={'on' in act ? !!act.on : undefined}
  onclick={act.click || (() => rate(song, what))} {...rest}>{#if what === 'grade' && act.on}<b>{act.on}</b>{:else}<Icon name={act.icon} />{/if}</Round>
