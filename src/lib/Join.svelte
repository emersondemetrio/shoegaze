<script>
  // Sign up or sign in, wherever you are. What you wanted to do is done right after.
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  import { join, joined, never } from './join.svelte.js';
  import { signUp, signIn } from './account.svelte.js';
  let { say } = $props();
  const WHY = { star: 'Keep Your Favorites', grade: 'Give It a Grade', mood: 'Set the Mood', nope: 'Send It Away', add: 'Make Your Own Playlists', follow: 'Follow This Band' };
  let box, old = $state(false), busy = $state(false), wrong = $state('');
  $effect(() => { if (join.open && !box.open) { wrong = ''; box.showModal(); } else if (!join.open && box.open) box.close(); });
  async function send(e) {
    e.preventDefault();
    const x = Object.fromEntries(new FormData(e.target)), form = e.target;
    busy = true; wrong = '';
    wrong = await (old ? signIn : signUp)(x.email.trim(), x.password);
    busy = false;
    if (wrong) { if (wrong.includes('has an account')) old = true; return; }
    form.reset(); say(old ? 'You are signed in.' : 'Welcome!'); joined();
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog id="join" bind:this={box} aria-labelledby="join-h" onclose={() => { if (join.open) never(); }} onclick={(e) => { if (e.target === box) box.close(); }}>
  {#if join.open}
    <form onsubmit={send}>
      <h2 id="join-h">{old ? 'Sign In' : WHY[join.why] || 'Your Own Shoegaze'}</h2>
      {#if !old}<p>Sign up, and your stars, grades and playlists are on your phone and your computer. Your favorites start with the editorial ones.</p>{/if}
      <label>Email<input type="email" name="email" autocomplete={old ? 'username' : 'email'} required /></label>
      <label>Password<input type="password" name="password" autocomplete={old ? 'current-password' : 'new-password'} minlength={old ? 1 : 8} maxlength="70" required /></label>
      <p role="alert">{wrong}</p>
      <Button class="yes" disabled={busy}>{busy ? 'One Moment' : old ? 'Sign In' : 'Sign Up'}</Button>
      <Button type="button" class="other" onclick={() => { old = !old; wrong = ''; }}>{old ? 'I Am New Here' : 'I Have an Account'}</Button>
      <Round class="shut" icon="close" aria-label="Close" onclick={() => box.close()} />
    </form>
  {/if}
</dialog>
