// Stars and grades. Kept in this browser at once, and in the repo after "keep on github".
import { store } from './store.js';

let saved = {};
try { saved = JSON.parse(store.get('marks')) || {}; } catch { /* start clean */ }
const marks = $state(saved);

export const loved = (song) => marks[song.id]?.star ?? song.loved ?? '';
export const gradeOf = (song) => marks[song.id]?.grade ?? song.grade ?? 0;
function set(song, mark) {
  marks[song.id] = { ...marks[song.id], ...mark };
  store.set('marks', JSON.stringify(marks));
}
export const toggleStar = (song) => set(song, { star: loved(song) ? '' : new Date().toISOString() });
export const setGrade = (song, grade) => set(song, { grade });

// What the repo does not have yet, as lines that tools/apply.mjs understands.
export const unsaved = (byId) => Object.entries(marks).flatMap(([id, m]) => {
  const song = byId.get(id);
  if (!song) return [];
  return [
    ...(m.star !== undefined && !m.star !== !song.loved ? [`${m.star ? 'love' : 'unlove'} ${id}`] : []),
    ...(m.grade !== undefined && m.grade !== (song.grade || 0) ? [`grade ${id} ${m.grade}`] : []),
  ];
});
