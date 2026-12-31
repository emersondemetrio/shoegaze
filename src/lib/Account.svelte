<script>
  // Sign in or sign up, or your account. The first time, in the admin's own browser: make the account.
  import Button from './Button.svelte';
  import Top from './Top.svelte';
  import { SERVER, wall } from './wall.svelte.js';
  import { account, signIn, signOut, signOutEverywhere, newPassword, canSetUp, setUp, signUp, leaveSite } from './account.svelte.js';
  import Avatar from './Avatar.svelte';
  import Row from './Row.svelte';
  import Shelf from '../phone/Shelf.svelte';
  import { phone } from './phone.svelte.js';
  let { numbers, latest, lists, bands, icon, player, playFrom, playList, rate } = $props();
  const ago = (at) => { const d = new Date(at), m = Math.round((Date.now() - d) / 60000); return m < 2 ? 'just now' : m < 60 ? `${m} minutes ago` : m < 120 ? 'an hour ago' : m < 1440 ? `${Math.floor(m / 60)} hours ago` : d.toLocaleDateString('en', { day: 'numeric', month: 'short' }); };
  let busy = $state(false), wrong = $state(''), said = $state(''), changing = $state(false), fresh = $state(false), leaving = $state(false);
  // svelte-ignore state_referenced_locally
  const first = $derived(!account.token && !wall.ready && canSetUp());
  const run = async (what, after) => { busy = true; wrong = said = ''; wrong = await what(); busy = false; if (!wrong) { said = after || ''; changing = leaving = false; } };
  function send(e) {
    e.preventDefault();
    const x = Object.fromEntries(new FormData(e.target)), form = e.target;
    if (leaving) run(() => leaveSite(x.password), 'your account is deleted');
    else if (changing) run(() => newPassword(x.old, x.password), 'password changed. your other devices are signed out').then(() => { if (!wrong) form.reset(); });
    else if (first) {
      if (x.password !== x.again) { wrong = 'the two passwords are not the same'; return; }
      run(() => setUp(x.email.trim(), x.password), 'your account is ready');
    } else run(() => (fresh ? signUp : signIn)(x.email.trim(), x.password));
  }
</script>

<Top name={account.token ? 'Account' : first ? 'Create your account' : fresh ? 'Sign up' : 'Sign in'}>
  {#snippet sub()}{#if account.token}{account.email}{account.admin ? ', admin' : ''}<small class="kept">{account.late ? 'some changes are not saved yet. it keeps trying' : 'everything is saved'}</small>{:else if first}you are the admin of this site{:else if !SERVER}not on this copy of the site{:else if !wall.ready}no account yet{:else}for your own favorites, grades, playlists and history{/if}{/snippet}
  {#snippet side()}{#if account.token}<span class="me1"><Avatar /></span>{/if}{/snippet}
</Top>
<main class="body account">
  {#if account.token}
    <div class="nums">{#each numbers as [n, says, to] (says)}<a href={to}><b>{n.toLocaleString('en')}</b>{says}</a>{/each}</div>
    {#if latest.length}<h3>history <a href="history">all of it</a></h3>
      <div class="rows">{#each latest as x, i (x.at + x.song.id)}<Row song={x.song} {player} play={() => playFrom(i)} {rate} note={[phone.on && x.song.name, ago(x.at)].filter(Boolean).join(', ')} />{/each}</div>{/if}
    <Shelf name="yours" {lists} {icon} {player} play={playList} />
    <Shelf name="bands I follow" round lists={bands} {player} play={playList} />
    <h3>settings</h3>
    <div class="chips sets">
      <Button aria-expanded={changing} onclick={() => { changing = !changing; leaving = false; wrong = said = ''; }}>change password</Button>
      <Button onclick={signOut}>sign out</Button><Button disabled={busy} onclick={() => run(signOutEverywhere)}>sign out everywhere</Button>
      {#if !account.admin}<Button aria-expanded={leaving} onclick={() => { leaving = !leaving; changing = false; wrong = said = ''; }}>delete account</Button>{/if}
    </div>
  {/if}
  {#if SERVER && (changing || leaving || !account.token)}
    <form class="signin" onsubmit={send}>
      {#if leaving}
        <p>your stars, grades, playlists and play counts are deleted. there is no way back</p>
        <input type="email" name="email" autocomplete="username" value={account.email} hidden readonly />
        <label>password<input type="password" name="password" autocomplete="current-password" required /></label>
        <Button class="p" disabled={busy}>delete my account</Button>
      {:else if changing}
        <input type="email" name="email" autocomplete="username" value={account.email} hidden readonly />
        <label>current password<input type="password" name="old" autocomplete="current-password" required /></label>
        <label>new password<input type="password" name="password" autocomplete="new-password" minlength="10" required /></label>
        <Button class="p" disabled={busy}>change password</Button>
      {:else if first}
        <label>email<input type="email" name="email" autocomplete="username" required /></label>
        <label>password<input type="password" name="password" autocomplete="new-password" minlength="10" required /></label>
        <label>again<input type="password" name="again" autocomplete="new-password" minlength="10" required /></label>
        <Button class="p" disabled={busy}>create account</Button>
      {:else}
        <label>email<input type="email" name="email" autocomplete="username" required /></label>
        <label>password<input type="password" name="password" autocomplete={fresh ? 'new-password' : 'current-password'} minlength={fresh ? 8 : 1} maxlength="70" required /></label>
        <Button class="p" disabled={busy}>{fresh ? 'sign up' : 'sign in'}</Button>
        <Button type="button" onclick={() => { fresh = !fresh; wrong = said = ''; }}>{fresh ? 'I have an account' : 'I am new here'}</Button>
      {/if}
    </form>
  {/if}
  <p class="tell" role="alert">{wrong || said}</p>
</main>
