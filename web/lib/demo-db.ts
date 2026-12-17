import "server-only";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

// Demo mode (DATABASE_URL=pglite): a whole Postgres runs inside the server process
// (PGlite, WebAssembly), built from the same migrations and seed on start. The same
// roles and row-level security apply as on Supabase. Data lives in memory only, so it
// starts again from the seed whenever the server restarts. For showing the site, never
// for real members.

type Rows = { rows: any[] };
export type DemoClient = { query: (sql: string, params?: unknown[]) => Promise<Rows>; release: () => void };

type PG = { query: (sql: string, params?: unknown[]) => Promise<Rows>; exec: (sql: string) => Promise<unknown> };
const g = globalThis as unknown as { __psDemo?: Promise<PG>; __psDemoQueue?: Promise<void> };

async function create(): Promise<PG> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { pgcrypto } = await import("@electric-sql/pglite/contrib/pgcrypto");
  const db = (await PGlite.create({ extensions: { pgcrypto } })) as unknown as PG;
  const dir = join(process.cwd(), "supabase");
  await db.exec(await readFile(join(dir, "local-stub.sql"), "utf8"));
  const files = (await readdir(join(dir, "migrations"))).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) await db.exec(await readFile(join(dir, "migrations", f), "utf8"));
  await db.exec(await readFile(join(dir, "seed.sql"), "utf8"));
  // Demo-only sample activity (interests waiting for the sample accounts' answer).
  await db.exec(await readFile(join(dir, "demo-seed.sql"), "utf8"));
  return db;
}

// PGlite cannot serialise JS arrays for enum-array parameters (it sends ""), so arrays go
// as Postgres array literals, which work for every array type. Same as what pg sends.
function toParam(v: unknown): unknown {
  if (!Array.isArray(v)) return v;
  const item = (x: unknown) => (x === null || x === undefined ? "NULL" : '"' + String(x).replace(/[\\"]/g, (c) => "\\" + c) + '"');
  return "{" + v.map(item).join(",") + "}";
}

/**
 * One connection, one transaction at a time: each caller waits for the previous
 * one to release. Same shape as pg's pool.connect() so lib/db.ts needs no other change.
 */
export async function connectDemo(): Promise<DemoClient> {
  if (!g.__psDemo) g.__psDemo = create().catch((e) => { g.__psDemo = undefined; throw e; });
  const db = await g.__psDemo;
  const prev = g.__psDemoQueue ?? Promise.resolve();
  let release!: () => void;
  const mine = new Promise<void>((r) => (release = r));
  g.__psDemoQueue = prev.then(() => mine);
  await prev;
  let done = false;
  return {
    query: (sql, params) => db.query(sql, params?.map(toParam)),
    release: () => {
      if (!done) {
        done = true;
        release();
      }
    },
  };
}
