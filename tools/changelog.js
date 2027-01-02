// The Changelog writes itself. Every build takes what came to main after `until` in public/data/changelog.json and puts it in its hour, so a push or a merged
// pull request shows up without anybody doing anything. The words are the message of the commit, or the title of the pull request.
// To write an hour by hand, put it in the file and move `until` to the time of the last commit it covers. Nothing here changes the file in the repo.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ZONE = 'America/Sao_Paulo', BEGAN = Date.UTC(2026, 11, 28), DAY = 86400000;
const LOOKS = ['sunset', 'colour trip', 'pastel', 'souvlaki', 'pink haze', 'treasure', 'stratosphere', 'loveless', 'nowhere', 'seabed sunset', 'noise', 'pipe dreams', 'around'];
// What nobody who listens would care about, or should read.
const QUIET = /\b(admins?|owner|security|passwords?|secrets?|tokens?|keys?|servers?|database|backups?|readme|drafts?|tests?|workflows?|wip|revert|typo)\b|^merge\b/i;

// The words of a commit, or ''. { at, by, subject, body, merge }
export function wordsOf({ by, subject, body = '', merge }) {
  if (/\[bot\]$/.test(by)) return '';
  const said = (merge && /^Merge pull request/.test(subject) ? body.trim().split('\n')[0] : subject).replace(/\s*\(#\d+\)/g, '').replace(/[.,]?\s*\b(closes|fixes|resolves) #\d+/gi, '').trim();
  return !said || QUIET.test(said) ? '' : said;
}
// A message as the name of a track and its text: "The name: and the rest", or "The name. And the rest."
function track(words) {
  const [, name, rest] = /^(.{3,60}?)(?::\s+|\.\s+)(.+)$/.exec(words) || [, words, ''];
  return [name.replace(/\.$/, ''), rest && sentence(rest)];
}
const sentence = (x) => x[0].toUpperCase() + x.slice(1) + (/[.!?]$/.test(x) ? '' : '.');

export function grow({ until, days }, commits) {
  const all = days.map((d) => ({ ...d, hours: d.hours.map((h) => ({ ...h })) }));
  for (const c of commits.filter((x) => Date.parse(x.at) > Date.parse(until)).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    const words = wordsOf(c); if (!words) continue;
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(c.at)).map((x) => [x.type, x.value]));
    const date = `${p.year}-${p.month}-${p.day}`, at = Number(p.hour), day = Math.round((Date.parse(date) - BEGAN) / DAY);
    let d = all.find((x) => x.day === day); if (!d) { d = { day, date, name: '', look: LOOKS[day % LOOKS.length], hours: [] }; all.push(d); }
    const h = d.hours.find((x) => x.at === at);
    if (!h) { const [name, text] = track(words); d.hours.push({ at, name, text }); d.hours.sort((a, b) => a.at - b.at); }
    else if (words !== h.name && !h.text.includes(sentence(words))) h.text = [h.text, sentence(words)].filter(Boolean).join(' ');
  }
  return { until, days: all.sort((a, b) => a.day - b.day) };
}

// What came to main, one line per push or merge, and not every step of a pull request.
export function commits() {
  const out = execFileSync('git', ['log', '--first-parent', '-400', '--format=%cI%x1f%an%x1f%P%x1f%s%x1f%b%x1e'], { encoding: 'utf8', maxBuffer: 1e7 });
  return out.split('\x1e').map((x) => x.trim()).filter(Boolean).map((x) => { const [at, by, parents, subject, body] = x.split('\x1f'); return { at, by, subject, body, merge: parents.includes(' ') }; });
}

export const changelog = () => {
  let out = '';
  return {
    name: 'changelog', apply: 'build', enforce: 'post', configResolved(c) { out = resolve(c.root, c.build.outDir); },
    closeBundle() {
      const file = join(out, 'data', 'changelog.json');
      try { writeFileSync(file, JSON.stringify(grow(JSON.parse(readFileSync(file, 'utf8')), commits()))); } catch (error) { this.warn('The changelog stays as it was written: ' + error.message); }
    },
  };
};
