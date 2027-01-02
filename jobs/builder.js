// Builds the site on my own server. Every minute it looks for something new on main. When the tests pass, the new version is there for the other projects, which start again with it.
// When something is broken the old version stays. GitHub builds the same thing (deploy.yml), as a spare: both number a version by the time of its commit, so it does not matter who is first.
//   /version.txt  /live.tgz  what the others take     /health  the last build
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const env = process.env, DATA = env.DATA || '/data', REPO = env.REPO || 'https://github.com/emersondemetrio/shoegaze.io.git', CODE = join(DATA, 'code'), LIVE = join(DATA, 'live.tgz'), VERSION = join(DATA, 'version.txt');
mkdirSync(DATA, { recursive: true });
const now = { state: 'waking up', version: existsSync(VERSION) ? Number(readFileSync(VERSION, 'utf8')) : 0 };
const run = (what, args, where = CODE, minutes = 10) => new Promise((done, fail) => {
  execFile(what, args, { cwd: where, timeout: minutes * 60000, maxBuffer: 1 << 26, env: { ...env, CI: '1' } }, (error, out, err) => (error ? fail(Object.assign(new Error(`${what} ${args.join(' ')}`), { said: (out + err).slice(-3000) })) : done(out.trim())));
});
let tried = '', lock = '', busy = false;
async function look() {
  if (busy) return; busy = true;
  try {
    const head = (await run('git', ['ls-remote', REPO, 'refs/heads/main'], DATA, 1)).split(/\s/)[0]; if (!head || head === tried) return;
    const began = Date.now(); now.state = 'building';
    if (!existsSync(join(CODE, '.git'))) { rmSync(CODE, { recursive: true, force: true }); await run('git', ['clone', '-q', '--filter=blob:none', REPO, CODE], DATA); }
    await run('git', ['fetch', '-q', 'origin', 'main']); await run('git', ['checkout', '-qf', '--detach', 'FETCH_HEAD']); await run('git', ['clean', '-fdxq', '-e', 'node_modules']);
    const at = await run('git', ['rev-parse', 'HEAD']), version = Number(await run('git', ['log', '-1', '--format=%ct']));
    tried = at;
    if (version <= now.version) { now.state = 'up to date'; return; }
    const packages = createHash('sha1').update(readFileSync(join(CODE, 'package-lock.json'))).digest('hex');
    if (packages !== lock || !existsSync(join(CODE, 'node_modules'))) { await run('npm', ['ci', '--no-audit', '--no-fund']); lock = packages; }
    await run('npm', ['test']); await run('bash', ['tools/live.sh', String(version)]);
    await run('tar', ['czf', LIVE + '.new', 'live']);
    renameSync(LIVE + '.new', LIVE); writeFileSync(VERSION, String(version));
    Object.assign(now, { state: 'up to date', version, commit: at, seconds: Math.round((Date.now() - began) / 1000), at: new Date().toISOString(), broken: undefined });
    console.log(`version ${version} (${at.slice(0, 7)}) in ${now.seconds} s: ${await run('git', ['log', '-1', '--format=%s'])}`);
  } catch (error) {
    // A broken build is not tried again until there is something new. A network that is away is.
    if (now.state === 'building' && /^(npm|bash)/.test(error.message)) now.broken = error.message; else tried = '';
    now.state = 'stopped: ' + error.message; console.error(now.state, '\n' + (error.said || ''));
  } finally { busy = false; }
}
createServer((req, res) => {
  if (req.url === '/version.txt') return res.end(String(now.version));
  if (req.url === '/live.tgz' && existsSync(LIVE)) { res.writeHead(200, { 'content-type': 'application/gzip', 'content-length': statSync(LIVE).size }); return createReadStream(LIVE).pipe(res); }
  if (req.url === '/health') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(now));
  res.writeHead(404).end();
}).listen(env.PORT || 8080, () => console.log('the builder is awake, version ' + now.version));
look(); setInterval(look, 60000);
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(0));
