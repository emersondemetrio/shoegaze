// My stories with songs and bands. Everybody reads them, only the admin writes them. They come with the wall.
// What is being written is kept in this browser until the database has it.
import { store } from './store.js';
import { SERVER, me, wall, setStory } from './wall.svelte.js';
import { ask } from './account.svelte.js';

export const ofSong = (song) => 's/' + song.id;
export const ofBand = (band) => 'b/' + band.songs[0].by;
export const storyOf = (about) => wall.stories[about];
export const canWrite = () => me.who === 'admin';
export const hasStory = (about) => canWrite() || !!storyOf(about);

const key = (about) => 'story ' + about;
export const draftOf = (about) => store.get(key(about));
export const keepDraft = (about, text) => store.set(key(about), text);
// Gives '' when it worked, or what went wrong.
export async function saveStory(about, text) {
  let saved = text ? { text, at: storyOf(about)?.at || new Date().toISOString() } : null;
  if (SERVER) {
    try {
      const x = await ask('shoegaze/story', { about, text });
      if (x.status !== 200) return x.status === 401 ? 'Sign in again to save it.' : 'Not saved. Try again.';
      saved = x.story;
    } catch { return 'No connection. Try again.'; }
  }
  setStory(about, saved); store.set(key(about), '');
  return '';
}

// Closed ones stay closed in this browser.
const closed = () => (store.get('closed stories') || '').split(' ').filter(Boolean);
export const isFolded = (about) => closed().includes(about);
export const fold = (about, yes) => store.set('closed stories', [...closed().filter((x) => x !== about), ...(yes ? [about] : [])].join(' '));
