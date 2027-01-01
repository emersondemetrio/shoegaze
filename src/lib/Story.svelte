<script>
  // My story with a song (Liner Notes) or a band (Me and ...), on the page itself. An empty line starts a new paragraph.
  // The first paragraph shows, the rest opens with a click on the title.
  // Only the admin sees the pencil. A page with no story shows nothing to anybody else.
  import Round from './Round.svelte';
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import { untrack } from 'svelte';
  import { loadWall } from './wall.svelte.js';
  import { storyOf, canWrite, draftOf, keepDraft, saveStory } from './stories.svelte.js';
  let { title, about } = $props(); // about: what it is about (stories.svelte.js)
  const story = $derived(storyOf(about)), parts = $derived((story?.text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean));
  const when = $derived(story && new Date(story.at).toLocaleDateString('en', { month: 'long', year: 'numeric' }));
  // One that was not saved yet is still open.
  const left = untrack(() => (canWrite() ? draftOf(about) : ''));
  let folded = $state(true);
  let writing = $state(!!left), text = $state(left || ''), wrong = $state(''), busy = $state(false);
  // This page can be older than what another tab or device saved: the newest text is fetched when writing starts and again
  // before saving. If it changed in the meantime, both texts are kept in the box.
  const now = () => story?.text || '';
  let base = untrack(now);
  const start = async () => {
    base = text = now(); wrong = ''; writing = true;
    await loadWall();
    if (writing && text === base) base = text = now();
  };
  async function done() {
    if (busy) return;
    busy = true;
    await loadWall();
    if (now() !== base && now() !== text.trim()) {
      text = [now(), text.trim()].filter(Boolean).join('\n\n'); base = now(); keepDraft(about, text); busy = false;
      wrong = 'It was changed in another tab. Both texts are here now. Save again when it is right.'; return;
    }
    wrong = text.trim() === now() ? (keepDraft(about, ''), '') : await saveStory(about, text.trim());
    busy = false; writing = !!wrong;
    if (!wrong) folded = false;
  }
  const grows = (node) => { void text; const y = scrollY; node.style.height = 'auto'; node.style.height = `${node.scrollHeight}px`; scrollTo(0, y); };
  const focus = (node) => { if (!left) node.focus({ preventScroll: true }); };
</script>

{#if parts.length || canWrite()}<section class="story" aria-label={title}>
  <h3>{#if parts.length > 1 && !writing}<Button plain class={['fold', { folded }]} aria-expanded={!folded} title={folded ? 'Open' : 'Close'} onclick={() => (folded = !folded)}>{title}<Icon name="down" /></Button>{:else}{title}{/if}{#if canWrite()}<Round icon={writing ? 'check' : 'edit'} on={writing} title={writing ? 'Save' : 'Write'} aria-label={writing ? 'Save' : 'Write'} onclick={writing ? done : start} />{/if}</h3>
  {#if writing}<textarea aria-label={title} placeholder="Where were you when you heard it?" maxlength="20000" value={text} oninput={(e) => { text = e.target.value; keepDraft(about, text); }} {@attach grows} {@attach focus}></textarea>{#if wrong}<small role="alert">{wrong}</small>{/if}
  {:else if parts.length}<p class="first">{parts[0]}</p>
    {#if parts.length > 1}<div class={['told', { folded }]} inert={folded}><div>{#each parts.slice(1) as p, i (i)}<p>{p}</p>{/each}<small>Emerson, {when}</small></div></div>{:else}<small>Emerson, {when}</small>{/if}{/if}
</section>{/if}
