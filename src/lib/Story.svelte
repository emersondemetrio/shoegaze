<script>
  // My story with a song (Liner Notes) or a band (Me and ...), on the page itself. An empty line starts a new paragraph.
  // Only the admin sees the pencil. A page with no story shows nothing to anybody else.
  import Round from './Round.svelte';
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import { untrack } from 'svelte';
  import { storyOf, canWrite, draftOf, keepDraft, saveStory, isFolded, fold } from './stories.svelte.js';
  let { title, about } = $props(); // about: what it is about (stories.svelte.js)
  const story = $derived(storyOf(about)), parts = $derived((story?.text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean));
  const when = $derived(story && new Date(story.at).toLocaleDateString('en', { month: 'long', year: 'numeric' }));
  // One that was not saved yet is still open.
  const left = untrack(() => (canWrite() ? draftOf(about) : ''));
  let folded = $state(untrack(() => isFolded(about)));
  const flip = () => { folded = !folded; fold(about, folded); };
  let writing = $state(!!left), text = $state(left || ''), wrong = $state(''), busy = $state(false);
  const start = () => { text = story?.text || ''; wrong = ''; writing = true; };
  async function done() {
    if (busy) return;
    busy = true;
    wrong = text.trim() === (story?.text || '') ? (keepDraft(about, ''), '') : await saveStory(about, text.trim());
    busy = false; writing = !!wrong;
    if (!wrong && folded) flip();
  }
  const grows = (node) => { void text; const y = scrollY; node.style.height = 'auto'; node.style.height = `${node.scrollHeight}px`; scrollTo(0, y); };
  const focus = (node) => { if (!left) node.focus({ preventScroll: true }); };
</script>

{#if parts.length || canWrite()}<section class="story" aria-label={title}>
  <h3>{#if parts.length && !writing}<Button plain class={['fold', { folded }]} aria-expanded={!folded} title={folded ? 'Open' : 'Close'} onclick={flip}>{title}<Icon name="down" /></Button>{:else}{title}{/if}{#if canWrite()}<Round icon={writing ? 'check' : 'edit'} on={writing} title={writing ? 'Save' : 'Write'} aria-label={writing ? 'Save' : 'Write'} onclick={writing ? done : start} />{/if}</h3>
  {#if writing}<textarea aria-label={title} placeholder="Where were you when you heard it?" maxlength="20000" value={text} oninput={(e) => { text = e.target.value; keepDraft(about, text); }} {@attach grows} {@attach focus}></textarea>{#if wrong}<small role="alert">{wrong}</small>{/if}
  {:else if parts.length}<div class={['told', { folded }]} inert={folded}><div>{#each parts as p, i (i)}<p>{p}</p>{/each}<small>Emerson, {when}</small></div></div>{/if}
</section>{/if}
