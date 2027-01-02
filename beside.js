// The files the server shares with the site. On the branch "live" they are next to it, in the repo they are in src/lib.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
export const beside = (name) => { const near = join(import.meta.dirname, name); return existsSync(near) ? near : join(import.meta.dirname, '..', 'src', 'lib', name); };
