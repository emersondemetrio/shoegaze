<script>
  // One thing you can do with a song: <Act what="star" {song} {rate} />. Icon, label, whether it is on, and what a click does are only written here.
  import Icon from './Icon.svelte';
  import Round from './Round.svelte';
  import Knob from './Knob.svelte';
  import { loved, gradeOf, moodsOf, renegade, toggleStar } from './marks.svelte.js';
  import { me } from './wall.svelte.js';
  let { what, song, rate, of = '', on, given, knob = false, class: look, ...rest } = $props(); // rate(song, what) opens the rest. of: said after the label. on: for similar, which is about the player. knob: the grade as a knob, in the player and in Best Songs. given: the grade to show, when it is not yours
  const ACTS = {
    star: () => ({ lamp: 'warm', on: loved(song), icon: loved(song) ? 'starred' : 'star', says: 'Favorite', click: () => toggleStar(song) }),
    add: () => ({ icon: 'addto', says: 'Add to Playlist' }),
    grade: () => { const g = given ?? gradeOf(song); return { lamp: 'warm', on: g, icon: 'rank', says: g ? `Grade: ${g} of 10` : 'Grade' }; },
    mood: () => ({ lamp: 'cool', on: me.who !== 'guest' && moodsOf(song).length > 0, icon: 'mood', says: 'Mood' }),
    nope: () => ({ lamp: 'red', on: renegade(song), icon: renegade(song) ? 'noped' : 'nope', says: renegade(song) ? 'Remove from Renegade Shoegaze' : 'Dislike' }),
    similar: () => ({ lamp: 'pink', on, icon: 'rabbit', says: 'Play Similar Songs' }),
    queue: () => ({ icon: 'queue', says: 'What Comes Next' }),
    song: () => ({ icon: 'more', says: 'More' }),
  };
  const act = $derived(ACTS[what]());
</script>

{#snippet face()}{#if what === 'grade' && act.on}<b>{act.on}</b>{:else}<Icon name={act.icon} />{/if}{/snippet}
{#if knob}<Knob class={what} steps={10} at={Math.max(0, (act.on || 1) - 1)} on={!!act.on} title={act.says} aria-label={of ? `${act.says}: ${of}` : act.says} onclick={() => rate(song, what)} {...rest}>{@render face()}</Knob>
{:else}<Round class={[look, what]} icon={act.icon} on={!!act.on} lamp={act.lamp} title={act.says} aria-label={of ? `${act.says}${what === 'song' ? ' for' : ':'} ${of}` : act.says} aria-pressed={'on' in act ? !!act.on : undefined}
  onclick={act.click || (() => rate(song, what))} {...rest}>{@render face()}</Round>{/if}
