<script>
  // Sign in, or your account. The first time, in the admin's own browser: make the account.
  import Top from './Top.svelte';
  import { SERVER, wall } from './wall.svelte.js';
  import { account, signIn, signOut, signOutEverywhere, newPassword, canSetUp, setUp } from './account.svelte.js';
  let busy = $state(false), wrong = $state(''), said = $state(''), changing = $state(false);
  // svelte-ignore state_referenced_locally
  const first = $derived(!account.token && !wall.ready && canSetUp());
  const run = async (what, after) => { busy = true; wrong = said = ''; wrong = await what(); busy = false; if (!wrong) { said = after || ''; changing = false; } };
  function send(e) {
    e.preventDefault();
    const x = Object.fromEntries(new FormData(e.target)), form = e.target;
    if (changing) run(() => newPassword(x.old, x.password), 'password changed. your other devices are signed out').then(() => { if (!wrong) form.reset(); });
    else if (first) {
      if (x.password !== x.again || x.dashboard !== x.dashboard2) { wrong = 'the two passwords are not the same'; return; }
      run(() => setUp(x.email.trim(), x.password, x.dashboard), 'your account is ready');
    } else run(() => signIn(x.email.trim(), x.password));
  }
</script>

<Top name={account.token ? 'Account' : first ? 'Create your account' : 'Sign in'}>
  {#snippet sub()}{#if account.token}{account.email}{account.admin ? ', admin' : ''}{:else if first}you are the admin of this site{:else if !SERVER}not on this copy of the site{:else if !wall.ready}no account yet{/if}{/snippet}
  {#snippet go()}{#if account.token}<button onclick={signOut}>sign out</button><button disabled={busy} onclick={() => run(signOutEverywhere)}>sign out everywhere</button><button aria-expanded={changing} onclick={() => { changing = !changing; wrong = said = ''; }}>change password</button>{/if}{/snippet}
</Top>
<main class="body">
  {#if account.token && account.admin && !changing}<p class="tell">{account.late ? 'some changes are not saved yet. it keeps trying' : 'everything you change is saved in the database'}</p>{/if}
  {#if SERVER && (changing || !account.token)}
    <form class="signin" onsubmit={send}>
      {#if changing}
        <input type="email" name="email" autocomplete="username" value={account.email} hidden readonly />
        <label>current password<input type="password" name="old" autocomplete="current-password" required /></label>
        <label>new password<input type="password" name="password" autocomplete="new-password" minlength="10" required /></label>
        <button class="p" disabled={busy}>change password</button>
      {:else if first}
        <label>email<input type="email" name="email" autocomplete="username" required /></label>
        <label>password for shoegaze.io<input type="password" name="password" autocomplete="new-password" minlength="10" required /></label>
        <label>again<input type="password" name="again" autocomplete="new-password" minlength="10" required /></label>
        <h3>dashboard</h3>
        <p>a second password, for the database at <a href="{SERVER}/_/" target="_blank" rel="noopener">{SERVER.replace('https://', '')}</a>. it can delete everything, so it has to be another one. same email</p>
        <label>password for the dashboard<input type="password" name="dashboard" autocomplete="off" data-1p-ignore minlength="10" required /></label>
        <label>again<input type="password" name="dashboard2" autocomplete="off" data-1p-ignore minlength="10" required /></label>
        <button class="p" disabled={busy}>create account</button>
      {:else}
        <label>email<input type="email" name="email" autocomplete="username" required /></label>
        <label>password<input type="password" name="password" autocomplete="current-password" required /></label>
        <button class="p" disabled={busy}>sign in</button>
      {/if}
    </form>
  {/if}
  <p class="tell" role="alert">{wrong || said}</p>
</main>
