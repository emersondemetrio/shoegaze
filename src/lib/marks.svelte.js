// Stars and grades. Kept in this browser at once, and in the repo after "keep on github".
import { store } from './store.js';

let saved = {};
try { saved = JSON.parse(store.get('marks')) || {}; } catch { /* start clean */ }
const marks = $state(saved);

export const loved = (song) => marks[song.id]?.star ?? song.loved ?? '';
export const gradeOf = (song) => marks[song.id]?.grade ?? song.grade ?? 0;
export const MOODS = ['hazy', 'colorful', 'dark', 'melancholic'];
// What Emerson says wins over the first guess.
export const moodsOf = (song) => marks[song.id]?.moods ?? song.moods ?? song.guess;
function set(song, mark) {
  marks[song.id] = { ...marks[song.id], ...mark };
  store.set('marks', JSON.stringify(marks));
}
export const toggleStar = (song) => set(song, { star: loved(song) ? '' : new Date().toISOString() });
// A YouTube link that Emerson found for a song without a video.
export const setVideo = (song, video) => set(song, { video });
export const pastedLinks = () => Object.fromEntries(Object.entries(saved).filter(([, m]) => m.video).map(([id, m]) => [id, m.video]));
export function readLink(text) {
  try {
    const url = new URL(text.trim());
    const v = url.hostname.endsWith('youtu.be') ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.split('/')[2];
    const at = (url.searchParams.get('t') || '0').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/) || [];
    return /(^|\.)(youtube\.com|youtu\.be)$/.test(url.hostname) && /^[\w-]{11}$/.test(v || '') ? { v, t: Number(at[1] || 0) * 3600 + Number(at[2] || 0) * 60 + Number(at[3] || 0) } : null;
  } catch { return null; }
}
export const toggleMood = (song, mood) => set(song, { moods: MOODS.filter((m) => moodsOf(song).includes(m) !== (m === mood)) });
// How often random picks a song. No grade counts as the middle, a star without a grade as an 8.
// Every 1.6 grades make it almost three times as likely (a softmax), so a low grade is rare and never impossible.
export function oddsOf(song) {
  const grade = gradeOf(song) || (loved(song) ? 8 : 5.5);
  return Math.exp((grade - 5.5) / 1.6);
}
export const setGrade = (song, grade) => set(song, { grade });

// What the repo does not have yet, as lines that tools/apply.mjs understands.
export const unsaved = (byId) => Object.entries(marks).flatMap(([id, m]) => {
  const song = byId.get(id);
  if (!song) return [];
  return [
    ...(m.video && !song.saved?.some((x) => x.v === m.video.v) ? [`video ${id} https://www.youtube.com/watch?v=${m.video.v}&t=${m.video.t}s`] : []),
    ...(m.star !== undefined && !m.star !== !song.loved ? [`${m.star ? 'love' : 'unlove'} ${id}`] : []),
    ...(m.moods && String(m.moods) !== String(song.moods ?? song.guess) ? [`mood ${id} ${m.moods.join(',') || 'none'}`] : []),
    ...(m.grade !== undefined && m.grade !== (song.grade || 0) ? [`grade ${id} ${m.grade}`] : []),
  ];
});
