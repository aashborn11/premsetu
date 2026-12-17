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
{
  // Applies any migration this database has not had yet, so a new migration
  // reaches an existing .localdb without wiping it.
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  if (fresh) await c.query(SUPABASE_STUB);
  const hadTable = (await c.query(`select to_regclass('public._local_migrations') is not null as t`)).rows[0].t;
  await c.query(`create table if not exists public._local_migrations (name text primary key, at timestamptz default now())`);
  await c.query(`alter table public._local_migrations enable row level security`);
  await c.query(`revoke all on public._local_migrations from anon, authenticated`);
  // Databases made before this table existed already have the first migration.
  if (!fresh && !hadTable) await c.query(`insert into public._local_migrations (name) values ('20261216000001_core.sql')`);
  const done = new Set((await c.query('select name from public._local_migrations')).rows.map((r) => r.name));
  for (const f of (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(f)) continue;
    await c.query('begin');
    await c.query(await readFile(join(MIGRATIONS_DIR, f), 'utf8'));
    await c.query('insert into public._local_migrations (name) values ($1)', [f]);
    await c.query('commit');
    console.log(`applied ${f}`);
  }
  if (fresh) {
    await c.query(await readFile(SEED_FILE, 'utf8'));
    console.log('loaded seed (every demo login uses the password PremSetu@123)');
  }
  await c.end();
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
    // Pay by UPI directly is shown too; a made-up UPI ID locally.
    UPI_ID: process.env.UPI_ID ?? 'premsetu.test@okaxis',
    ADMIN_EMAIL: process.env.ADMIN_EMAIL ?? 'admin@premsetu.test',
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
