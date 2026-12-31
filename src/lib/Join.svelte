<script>
  // Sign up or sign in, wherever you are. What you wanted to do is done right after.
  import Button from './Button.svelte';
  import Modal from './Modal.svelte';
  import { join, joined, never } from './join.svelte.js';
  import { signUp, signIn } from './account.svelte.js';
  let { say } = $props();
  const WHY = { star: 'Keep Your Favorites', grade: 'Give It a Grade', mood: 'Set the Mood', colors: 'Choose the Colors', nope: 'Send It Away', add: 'Make Your Own Playlists', follow: 'Follow This Band' };
  let box = $state(), old = $state(false), busy = $state(false), wrong = $state('');
  $effect(() => { if (!box) return; if (join.open && !box.open) { wrong = ''; box.showModal(); } else if (!join.open && box.open) box.close(); });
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

<Modal id="join" bind:box title={old ? 'Sign In' : WHY[join.why] || 'Your Own Shoegaze'} sub={old ? '' : 'Sign up, and your stars, grades and playlists are on your phone and your computer. Your favorites start with the editorial ones.'} onclose={() => { if (join.open) never(); }}>
  {#if join.open}
    <form class="asks" onsubmit={send}>
      <label>Email<input type="email" name="email" autocomplete={old ? 'username' : 'email'} required /></label>
      <label>Password<input type="password" name="password" autocomplete={old ? 'current-password' : 'new-password'} minlength={old ? 1 : 8} maxlength="70" required /></label>
      <p role="alert">{wrong}</p>
      <Button class="yes" disabled={busy}>{busy ? 'One Moment' : old ? 'Sign In' : 'Sign Up'}</Button>
      <Button plain type="button" class="other" onclick={() => { old = !old; wrong = ''; }}>{old ? 'I Am New Here' : 'I Have an Account'}</Button>
    </form>
  {/if}
</Modal>
