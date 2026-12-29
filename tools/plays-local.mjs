// The play counts server on this computer, with a database in memory: node tools/plays-local.mjs
// Then: VITE_PLAYS=http://localhost:8140 npm run dev
import { createServer } from 'node:http';
import { PGlite } from '@electric-sql/pglite';
import { server } from '../server/plays.js';
const db = new PGlite(), answer = server(async (text, values) => (await db.query(text, values)).rows);
createServer(async (req, res) => {
  const body = []; for await (const part of req) body.push(part);
  const r = await answer(new Request('http://localhost' + req.url, { method: req.method, headers: req.headers, ...(req.method === 'POST' && { body: Buffer.concat(body) }) }));
  res.writeHead(r.status, { ...Object.fromEntries(r.headers), 'access-control-allow-origin': req.headers.origin || '*' }).end(Buffer.from(await r.arrayBuffer()));
}).listen(8140, () => console.log('http://localhost:8140'));
