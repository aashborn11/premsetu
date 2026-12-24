// Local Postgres (embedded: no Docker, no cloud) with the parts of Supabase the
// migrations rely on stubbed: the roles, auth.users + auth.uid() and the storage
// tables. Adapted from BeyondWay's scripts/lib/localdb.mjs.
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import { readdir, readFile, mkdtemp, rm, chmod } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:net';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const MIGRATIONS_DIR = join(root, 'supabase', 'migrations');
export const SEED_FILE = join(root, 'supabase', 'seed.sql');

export const SUPABASE_STUB = readFileSync(join(root, 'supabase', 'local-stub.sql'), 'utf8');

const freePort = () => new Promise((resolve, reject) => {
  const s = createServer();
  s.once('error', reject);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});
const PG_CTL = join(root, 'node_modules', '@embedded-postgres', 'windows-x64', 'native', 'bin', 'pg_ctl.exe');

// What Supabase projects made before May 30, 2026 did to every new public object.
const OLD_DEFAULTS = ['tables', 'sequences', 'functions']
  .map((k) => `alter default privileges in schema public grant all on ${k} to anon, authenticated, service_role;`).join('\n');

export async function startDb({ seed = false, oldDefaults = false } = {}) {
  const port = await freePort();
  const dir = await mkdtemp(join(tmpdir(), 'ps-pg-'));
  // Run as root (CI containers), embedded Postgres drops to its own user, which must reach this folder.
  const root0 = process.getuid?.() === 0;
  if (root0) await chmod(dir, 0o777);
  const dataDir = root0 ? join(dir, 'data') : dir;
  const server = new EmbeddedPostgres({
    databaseDir: dataDir, user: 'postgres', password: 'pw', port, persistent: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: () => {}, onError: () => {},
  });
  await server.initialise();
  await server.start();
  const client = new pg.Client({ host: '127.0.0.1', port, user: 'postgres', password: 'pw', database: 'postgres' });
  await client.connect();
  await client.query(SUPABASE_STUB);
  if (oldDefaults) await client.query(OLD_DEFAULTS);
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();
  for (const f of files) {
    try {
      await client.query(await readFile(join(MIGRATIONS_DIR, f), 'utf8'));
    } catch (e) {
      throw new Error(`migration ${f} failed: ${e.message}`);
    }
  }
  if (seed) await client.query(await readFile(SEED_FILE, 'utf8'));
  return {
    client, port, files,
    async stop() {
      await client.end();
      // pg_ctl first: embedded-postgres' own stop() can hang on Windows.
      try { execFileSync(PG_CTL, ['stop', '-m', 'immediate', '-D', dataDir], { stdio: 'ignore', timeout: 20000 }); } catch { /* already stopped */ }
      await Promise.race([server.stop().catch(() => {}), new Promise((r) => setTimeout(r, 3000).unref())]);
      await rm(dir, { recursive: true, force: true }).catch(() => {});
    },
  };
}

// Run fn as a signed-in user (role authenticated, auth.uid() = id) or as anon,
// inside a transaction that is always rolled back.
export async function as(client, who, fn) {
  await client.query('begin');
  try {
    if (who === 'anon') {
      await client.query('set local role anon');
    } else if (who === 'service') {
      await client.query('set local role service_role');
    } else {
      await client.query(`select set_config('request.jwt.claim.sub', $1, true)`, [who]);
      await client.query('set local role authenticated');
    }
    return await fn();
  } finally {
    await client.query('rollback');
  }
}
