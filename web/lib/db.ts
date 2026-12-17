import "server-only";
import { Pool, type PoolClient } from "pg";
import { env } from "./env";
import { connectDemo, type DemoClient } from "./demo-db";

// One pool per server process (kept on globalThis so dev hot-reloads reuse it).
const g = globalThis as unknown as { __psPool?: Pool };

function pool(): Pool {
  if (!g.__psPool) {
    const url = env().DATABASE_URL;
    g.__psPool = new Pool({
      connectionString: url,
      max: 5,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false },
    });
  }
  return g.__psPool;
}

export type Q = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>;

async function tx<T>(setup: (c: PoolClient | DemoClient) => Promise<void>, fn: (q: Q) => Promise<T>): Promise<T> {
  const client: PoolClient | DemoClient = env().DATABASE_URL === "pglite" ? await connectDemo() : await pool().connect();
  try {
    await client.query("begin");
    await setup(client);
    const q: Q = async (sql, params) => (await client.query(sql, params)).rows;
    const out = await fn(q);
    await client.query("commit");
    return out;
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

/**
 * Run queries as a user, exactly like Supabase's API does: the role becomes
 * `authenticated` (or `anon` when signed out) and auth.uid() returns userId.
 * Row Level Security in the database decides what each query may see or change.
 */
export function asUser<T>(userId: string | null, fn: (q: Q) => Promise<T>): Promise<T> {
  return tx(async (c) => {
    if (userId) {
      await c.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
      await c.query("set local role authenticated");
    } else {
      await c.query("set local role anon");
    }
  }, fn);
}

/**
 * Run queries with full rights. Only for trusted server work that has already
 * been verified: payment webhooks, sign-up bootstrap. Never with browser input
 * that has not been checked.
 */
export function asService<T>(fn: (q: Q) => Promise<T>): Promise<T> {
  return tx(async (c) => {
    await c.query("set local role service_role");
  }, fn);
}

/** Direct, unscoped access for the local-mode auth tables only. */
export function asOwner<T>(fn: (q: Q) => Promise<T>): Promise<T> {
  return tx(async () => {}, fn);
}
