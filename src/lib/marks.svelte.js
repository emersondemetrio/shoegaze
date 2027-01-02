// Stars, grades and the rest. Kept in this browser at once. The admin's changes go on to the database (account.svelte.js) and leave this browser's list.
// What counts: the changes made here, then what you said before (the database), and for the admin songs.json.
// Emerson's stars and grades are the editorial ones: `lovedThere` and `gradeThere`. A new account starts with a copy of his stars.
import { store } from './store.js';
import { wall, me, said } from './wall.svelte.js';
import { need } from './join.svelte.js';
import { playsOf } from './plays.svelte.js';

let saved = {};
try { saved = JSON.parse(store.get('marks')) || {}; } catch { /* start clean */ }
const marks = $state(saved);

const admin = () => me.who === 'admin';
const mine = (song, what, first) => marks[song.id]?.[what] ?? said('songs')[song.id]?.[what] ?? (admin() ? first : undefined);
export const loved = (song) => mine(song, 'star', song.loved) ?? '';
export const gradeOf = (song) => mine(song, 'grade', song.grade) ?? 0;
export const lovedThere = (song) => wall.songs[song.id]?.star ?? song.loved ?? '';
export const gradeThere = (song) => wall.songs[song.id]?.grade ?? song.grade ?? 0;
// The grade on the page: yours, or the editorial one while you have no account.
export const gradeShown = (song) => (me.who === 'guest' ? gradeThere(song) : gradeOf(song));
// In alphabetical order, as they show.
export const MOODS = ['colorful', 'dark', 'dreamy', 'electronic', 'hazy', 'melancholic'];
// Yours, then what Emerson says, then the first guess.
const moodsBefore = (song) => said('songs')[song.id]?.moods ?? wall.songs[song.id]?.moods ?? song.moods ?? song.guess;
export const moodsOf = (song) => marks[song.id]?.moods ?? moodsBefore(song);
// The mood a record is colored in: the one of the playlist it plays from, or the first one of the song.
export const moodOf = (song, list) => { const some = moodsOf(song); return some.includes(list?.mood) ? list.mood : some[0]; };
function set(song, mark) {
  marks[song.id] = { ...marks[song.id], ...mark };
  store.set('marks', JSON.stringify(marks));
}
const star = (song) => set(song, { star: new Date().toISOString(), ...(renegade(song) && { nope: '' }) });
export function toggleStar(song) {
  if (!need('star', () => { if (!loved(song)) star(song); })) return;
  if (loved(song)) set(song, { star: '' }); else star(song);
}
// Thumbs down: the song goes to Renegade Shoegaze. It cannot be a favorite at the same time.
export const renegade = (song) => mine(song, 'nope', song.renegade) ?? '';
export const sendAway = (song) => set(song, { nope: new Date().toISOString(), ...(loved(song) && { star: '' }) });
export const forgive = (song) => set(song, { nope: '' });
// Not shoegaze: gone everywhere at once.
// Songs that went with the playlist they came with, until the next visit. Then the database leaves them out (db/pb_hooks/add.js).
const left = $state({});
export const leave = (songs, away = true) => { for (const s of songs) left[s.id] = away; };
export const removed = (song) => !!(left[song.id] || ((admin() ? marks[song.id]?.gone : undefined) ?? wall.songs[song.id]?.gone));
export const takeOut = (song) => set(song, { gone: new Date().toISOString() });
export const takenOut = () => [...new Set([...Object.keys(marks), ...Object.keys(wall.songs)])].filter((id) => removed({ id }));
// For undo: how it was. It is a change like any other, because the first one may be in the database already.
export const marksOf = (song) => ({ star: loved(song), nope: renegade(song), gone: '' });
export const putBack = set;
// A link that Emerson found for a song without a video. YouTube and SoundCloud play at once.
// Bandcamp's player wants a number that only the server can look up.
export const setVideo = (song, video) => set(song, { video });
export const pastedLinks = () => Object.fromEntries([...Object.entries(wall.songs), ...Object.entries(marks)].filter(([, m]) => m.video?.v).map(([id, m]) => [id, { ...m.video }]));
// A whole album in one video, as its songs (split.js). null: one song again.
export const setSplit = (song, split) => set(song, { split });
export const splits = () => Object.fromEntries([...Object.entries(wall.songs), ...(admin() ? Object.entries(marks) : [])].filter(([, m]) => m.split !== undefined).map(([id, m]) => [id, m.split && { v: m.split.v, songs: m.split.songs.map((s) => ({ ...s })) }]).reduce((out, [id, x]) => out.set(id, x), new Map()));
export function readLink(text) {
  try {
    const url = new URL(text.trim()), path = url.pathname.replace(/\/$/, ''), parts = path.split('/').length - 1;
    if (url.protocol !== 'https:') return null;
    if (/^((www|m)\.)?soundcloud\.com$/.test(url.hostname) && parts > 1 && parts < 4 && path.split('/')[2] !== 'sets') {
      const link = 'https://soundcloud.com' + path;
      return { v: 'soundcloud ' + link, on: 'soundcloud', link, t: 0 };
    }
    if (url.hostname.endsWith('.bandcamp.com') && path.startsWith('/track/')) return { on: 'bandcamp', link: url.origin + path };
    const v = url.hostname.endsWith('youtu.be') ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.split('/')[2];
    const at = (url.searchParams.get('t') || '0').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/) || [];
    return /(^|\.)(youtube\.com|youtu\.be)$/.test(url.hostname) && /^[\w-]{11}$/.test(v || '') ? { v, t: Number(at[1] || 0) * 3600 + Number(at[2] || 0) * 60 + Number(at[3] || 0) } : null;
  } catch { return null; }
}
export const toggleMood = (song, mood) => need('mood', () => toggleMood(song, mood)) && set(song, { moods: MOODS.filter((m) => moodsOf(song).includes(m) !== (m === mood)) });
// How often random picks a song. No grade counts as the middle, a star without a grade as an 8.
// Every 1.6 grades make it almost three times as likely (a softmax), so a low grade is rare and never impossible.
// A renegade gets a twentieth of its chance, also when grades do not count.
export const RARE = 1 / 20;
export function oddsOf(song, dice) {
  // Every time you finish a song counts like half a grade more, up to two grades.
  const guest = me.who === 'guest', given = gradeShown(song);
  const grade = (given || ((guest ? lovedThere(song) : loved(song)) ? 8 : 5.5)) + Math.min(2, (playsOf(song)?.f || 0) / 2);
  return (dice ? 1 : Math.exp((grade - 5.5) / 1.6)) * (renegade(song) ? RARE : 1);
}
export const setGrade = (song, grade) => need('grade', () => setGrade(song, grade)) && set(song, { grade });

// What differs from the database and songs.json: { songId: { star, grade, ... } }
export const unsaved = (byId) => {
  const out = {};
  for (const [id, m] of Object.entries(marks)) {
    const known = byId.get(id), was = said('songs')[id] || {};
    if (!known) continue;
    const song = admin() ? known : {}; // songs.json is Emerson's
    const news = {};
    if (m.star !== undefined && !m.star !== !(was.star ?? song.loved)) news.star = m.star;
    if (m.nope !== undefined && !m.nope !== !(was.nope ?? song.renegade)) news.nope = m.nope;
    if (admin() && m.gone !== undefined && !m.gone !== !was.gone) news.gone = m.gone;
    if (m.grade !== undefined && m.grade !== (was.grade ?? song.grade ?? 0)) news.grade = m.grade;
    if (m.moods && String(m.moods) !== String(moodsBefore(known))) news.moods = [...m.moods];
    if (admin() && m.video && (m.video.on ? ![was.video?.page, was.video?.link, song.links?.[m.video.on]].includes(m.video.link) : was.video?.v !== m.video.v && !song.saved?.some((x) => x.v === m.video.v))) news.video = { ...m.video };
    if (admin() && m.split !== undefined && JSON.stringify(m.split) !== JSON.stringify(was.split ?? null)) news.split = m.split && { v: m.split.v, songs: m.split.songs.map((s) => ({ ...s })) };
    if (Object.keys(news).length) out[id] = news;
  }
  return out;
};
// All of it, also what is only in songs.json. For the first time the admin signs in.
export const everything = (songs) => Object.fromEntries(songs.map((s) => [s.id, { ...(loved(s) && { star: loved(s) }), ...(renegade(s) && { nope: renegade(s) }), ...(gradeOf(s) && { grade: gradeOf(s) }), ...((marks[s.id]?.moods || s.moods) && { moods: [...moodsOf(s)] }), ...(removed(s) && { gone: new Date().toISOString() }) }]).filter(([, x]) => Object.keys(x).length));
// The database has them now, so this browser lets go. Otherwise an old star here would win over what another device says later.
export function settle(byId) {
  const open = unsaved(byId);
  for (const id of Object.keys(marks)) if (byId.has(id)) { if (open[id]) marks[id] = open[id]; else delete marks[id]; }
  store.set('marks', JSON.stringify(marks));
}
export function dropMarks() { for (const id of Object.keys(marks)) delete marks[id]; store.set('marks', '{}'); }
// The same as lines for a "wall" issue (tools/apply.mjs). Only for a copy of the site without a server.
export const asLines = (songs, byId) => Object.entries(songs).flatMap(([id, x]) => {
  if (x.gone) return [`remove ${id} ${byId.get(id).artist} - ${byId.get(id).title}`];
  return [x.video && `video ${id} ${x.video.on ? x.video.link : `https://www.youtube.com/watch?v=${x.video.v}&t=${x.video.t}s`}`, x.star !== undefined && `${x.star ? 'love' : 'unlove'} ${id}`,
    x.nope !== undefined && `${x.nope ? 'renegade' : 'forgive'} ${id}`, x.moods && `mood ${id} ${x.moods.join(',') || 'none'}`, x.grade !== undefined && `grade ${id} ${x.grade}`].filter(Boolean);
});
