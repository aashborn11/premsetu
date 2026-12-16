// npm run dev:local — the whole app on this laptop, no cloud account needed.
//   1. Starts a persistent embedded Postgres in .localdb/ (port 54329).
//   2. First run only: adds the Supabase stub, applies every migration, loads the seed.
//   3. Starts `next dev` (or `next start` with --prod) in local mode against it.
// Ctrl+C stops both. Delete .localdb/ to start again from the seed.
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUPABASE_STUB, MIGRATIONS_DIR, SEED_FILE } from '../tests/db/localdb.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = join(root, '.localdb', 'pg');
const secretFile = join(root, '.localdb', 'secret');
const PORT = 54329;
const prod = process.argv.includes('--prod');
const fresh = !existsSync(join(dataDir, 'PG_VERSION'));

await mkdir(join(root, '.localdb'), { recursive: true });
const server = new EmbeddedPostgres({
  databaseDir: dataDir, user: 'postgres', password: 'pw', port: PORT, persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: () => {}, onError: () => {},
});
if (fresh) await server.initialise();
await server.start();

const url = `postgresql://postgres:pw@127.0.0.1:${PORT}/postgres`;
if (fresh) {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  await c.query(SUPABASE_STUB);
  for (const f of (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort()) {
    await c.query(await readFile(join(MIGRATIONS_DIR, f), 'utf8'));
    console.log(`applied ${f}`);
  }
  await c.query(await readFile(SEED_FILE, 'utf8'));
  await c.end();
  console.log('loaded seed (every demo login uses the password PremSetu@123)');
}

if (!existsSync(secretFile)) await writeFile(secretFile, randomBytes(32).toString('hex'));
const secret = (await readFile(secretFile, 'utf8')).trim();

const nextBin = join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
const child = spawn(process.execPath, [nextBin, prod ? 'start' : 'dev', '-p', process.env.PORT ?? '3000'], {
  cwd: root,
  stdio: 'inherit',
  env: {
    ...process.env,
    PREMSETU_MODE: 'local',
    DATABASE_URL: url,
    SESSION_SECRET: secret,
    SITE_URL: process.env.SITE_URL ?? `http://localhost:${process.env.PORT ?? '3000'}`,
    PAYMENT_PROVIDER: 'mock',
  },
});

let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  child.kill();
  const pgCtl = join(root, 'node_modules', '@embedded-postgres', 'windows-x64', 'native', 'bin', 'pg_ctl.exe');
  try { execFileSync(pgCtl, ['stop', '-m', 'fast', '-D', dataDir], { stdio: 'ignore', timeout: 20000 }); }
  catch { await server.stop().catch(() => {}); }
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
child.on('exit', stop);
