// Runs on Vercel, with a Neon database. Vercel sets DATABASE_URL when the two are connected.
import { neon } from '@neondatabase/serverless';
import { server } from '../plays.js';
const sql = neon(process.env.DATABASE_URL);
const answer = server((text, values) => sql.query(text, values));
export { answer as POST, answer as OPTIONS };
