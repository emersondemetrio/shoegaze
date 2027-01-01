<script>
  // Sign in or sign up, or your account. The first time, in the admin's own browser: make the account.
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  import { sync, setSync } from './sync.svelte.js';
  import Top from './Top.svelte';
  import { SERVER, wall } from './wall.svelte.js';
  import { account, signIn, signOut, signOutEverywhere, newPassword, canSetUp, setUp, signUp, leaveSite } from './account.svelte.js';
  import { lights, setLights } from './lights.svelte.js';
  import MyPage from './MyPage.svelte';
  import Avatar from './Avatar.svelte';
  import Row from './Row.svelte';
  import Shelf from '../phone/Shelf.svelte';
  import { phone } from './phone.svelte.js';
  let { numbers, latest, lists, bands, icon, player, playFrom, playList, rate } = $props();
  const ago = (at) => { const d = new Date(at), m = Math.round((Date.now() - d) / 60000); return m < 2 ? 'Just now' : m < 60 ? `${m} minutes ago` : m < 120 ? 'An hour ago' : m < 1440 ? `${Math.floor(m / 60)} hours ago` : d.toLocaleDateString('en', { day: 'numeric', month: 'short' }); };
  let busy = $state(false), wrong = $state(''), said = $state(''), changing = $state(false), fresh = $state(false), leaving = $state(false);
  // svelte-ignore state_referenced_locally
  const first = $derived(!account.token && !wall.ready && canSetUp());
  const run = async (what, after) => { busy = true; wrong = said = ''; wrong = await what(); busy = false; if (!wrong) { said = after || ''; changing = leaving = false; } };
  function send(e) {
    e.preventDefault();
    const x = Object.fromEntries(new FormData(e.target)), form = e.target;
    if (leaving) run(() => leaveSite(x.password), 'Your account is deleted.');
    else if (changing) run(() => newPassword(x.old, x.password), 'Password changed. Your other devices are signed out.').then(() => { if (!wrong) form.reset(); });
    else if (first) {
      if (x.password !== x.again) { wrong = 'The two passwords are not the same.'; return; }
      run(() => setUp(x.email.trim(), x.password), 'Your account is ready.');
    } else run(() => (fresh ? signUp : signIn)(x.email.trim(), x.password));
  }
</script>

<Top name={account.token ? 'Account' : first ? 'Create Your Account' : fresh ? 'Sign Up' : 'Sign In'}>
  {#snippet sub()}{#if account.token}{account.email}{account.admin ? ', Admin' : ''}<small class="kept">{account.late ? 'Some changes are not saved yet. It keeps trying.' : 'Everything is saved.'}</small>{:else if first}You are the admin of this site.{:else if !SERVER}Not on this copy of the site.{:else if !wall.ready}No account yet.{:else}For your own favorites, grades, playlists and history.{/if}{/snippet}
  {#snippet side()}{#if account.token}<span class="me1"><Avatar /></span>{/if}{/snippet}
</Top>
<main class="body account">
  {#if account.token}
    {#if account.admin}<div class="chips"><Button href="add" icon="plus">Add from YouTube</Button></div>{/if}
    <div class="nums">{#each numbers as [n, says, to] (says)}<a href={to}><b>{n.toLocaleString('en')}</b>{says}</a>{/each}</div>
    {#if SERVER}<MyPage {player} />{/if}
    {#if latest.length}<h3>History <a href="history">All of It</a></h3>
      <div class="rows">{#each latest as x, i (x.at + x.song.id)}<Row song={x.song} {player} play={() => playFrom(i)} {rate} note={[phone.on && x.song.name, ago(x.at)].filter(Boolean).join(', ')} />{/each}</div>{/if}
    <Shelf name="Yours" {lists} {icon} {player} play={playList} />
    <Shelf name="Bands I Follow" round lists={bands} {player} play={playList} />
    <h3>Settings</h3>
    {#if sync.can}<Button plain class="sync" role="switch" aria-checked={sync.on} onclick={() => setSync(!sync.on)}><Round as="i" lamp="cool" on={sync.on} icon="devices" /><span>Sync Players<small>All your devices show the same song, and one of them plays it.</small></span></Button>{/if}
    <Button plain class="sync" role="switch" aria-checked={lights.on} onclick={() => setLights(!lights.on)}><Round as="i" lamp="page" on={lights.on} icon="tune" /><span>Time Bar Lights<small>The line of the song changes with the colors. Off, it is a plain line.</small></span></Button>
    <div class="chips sets">
      <Button aria-expanded={changing} onclick={() => { changing = !changing; leaving = false; wrong = said = ''; }}>Change Password</Button>
      <Button onclick={signOut}>Sign Out</Button><Button disabled={busy} onclick={() => run(signOutEverywhere)}>Sign Out Everywhere</Button>
      {#if !account.admin}<Button aria-expanded={leaving} onclick={() => { leaving = !leaving; changing = false; wrong = said = ''; }}>Delete Account</Button>{/if}
    </div>
  {/if}
  {#if SERVER && (changing || leaving || !account.token)}
    <form class="signin" onsubmit={send}>
      {#if leaving}
        <p>Your stars, grades, playlists and play counts are deleted. There is no way back.</p>
        <input type="email" name="email" autocomplete="username" value={account.email} hidden readonly />
        <label>Password<input type="password" name="password" autocomplete="current-password" required /></label>
        <Button class="p" disabled={busy}>Delete My Account</Button>
      {:else if changing}
        <input type="email" name="email" autocomplete="username" value={account.email} hidden readonly />
        <label>Current Password<input type="password" name="old" autocomplete="current-password" required /></label>
        <label>New Password<input type="password" name="password" autocomplete="new-password" minlength="10" required /></label>
        <Button class="p" disabled={busy}>Change Password</Button>
      {:else if first}
        <label>Email<input type="email" name="email" autocomplete="username" required /></label>
        <label>Password<input type="password" name="password" autocomplete="new-password" minlength="10" required /></label>
        <label>Again<input type="password" name="again" autocomplete="new-password" minlength="10" required /></label>
        <Button class="p" disabled={busy}>Create Account</Button>
      {:else}
        <label>Email<input type="email" name="email" autocomplete="username" required /></label>
        <label>Password<input type="password" name="password" autocomplete={fresh ? 'new-password' : 'current-password'} minlength={fresh ? 8 : 1} maxlength="70" required /></label>
        <Button class="p" disabled={busy}>{fresh ? 'Sign Up' : 'Sign In'}</Button>
        <Button type="button" onclick={() => { fresh = !fresh; wrong = said = ''; }}>{fresh ? 'I Have an Account' : 'I Am New Here'}</Button>
      {/if}
    </form>
  {/if}
  <p class="tell" role="alert">{wrong || said}</p>
</main>
