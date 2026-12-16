// Local Postgres (embedded: no Docker, no cloud) with the parts of Supabase the
// migrations rely on stubbed: the roles, auth.users + auth.uid(), the storage
// tables, and Supabase's permissive default grants — so the tests prove RLS is
// what actually protects each table. Adapted from BeyondWay's scripts/lib/localdb.mjs.
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import { readdir, readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createServer } from 'node:net';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const MIGRATIONS_DIR = join(root, 'supabase', 'migrations');
export const SEED_FILE = join(root, 'supabase', 'seed.sql');

export const SUPABASE_STUB = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  phone text,
  encrypted_password text,
  raw_user_meta_data jsonb
);
create function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
                  (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid
$$;
create schema storage;
create table storage.buckets (id text primary key, name text not null, public boolean default false);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name text not null,
  owner uuid
);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$
  select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
$$;
grant usage on schema public, auth, storage to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant all on storage.objects to anon, authenticated, service_role;
grant execute on function storage.foldername(text) to anon, authenticated, service_role;
-- what a stock Supabase project does to every new public object:
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

const freePort = () => new Promise((resolve, reject) => {
  const s = createServer();
  s.once('error', reject);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});
const PG_CTL = join(root, 'node_modules', '@embedded-postgres', 'windows-x64', 'native', 'bin', 'pg_ctl.exe');

export async function startDb({ seed = false } = {}) {
  const port = await freePort();
  const dir = await mkdtemp(join(tmpdir(), 'ps-pg-'));
  const server = new EmbeddedPostgres({
    databaseDir: dir, user: 'postgres', password: 'pw', port, persistent: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: () => {}, onError: () => {},
  });
  await server.initialise();
  await server.start();
  const client = new pg.Client({ host: '127.0.0.1', port, user: 'postgres', password: 'pw', database: 'postgres' });
  await client.connect();
  await client.query(SUPABASE_STUB);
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
      try { execFileSync(PG_CTL, ['stop', '-m', 'immediate', '-D', dir], { stdio: 'ignore', timeout: 20000 }); } catch { /* already stopped */ }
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
