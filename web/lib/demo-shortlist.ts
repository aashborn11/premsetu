import "server-only";
import { cookies } from "next/headers";
import { isDemo } from "./env";

/**
 * Demo only. On Vercel the demo database lives in each server instance's memory, so a save made on one
 * instance is missing on the next request if it lands elsewhere ("Saved" then an empty shortlist).
 * We keep a copy of the visitor's shortlist in a cookie and put it back before reading. The cookie only
 * feeds the same RLS-checked insert/delete the save button runs, for the signed-in person's own rows.
 */
const NAME = "ps_demo_sl";
const MAX = 40;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function read(uid: string): Promise<string[] | null> {
  const raw = (await cookies()).get(NAME)?.value;
  if (!raw) return null;
  const [owner, list = ""] = raw.split(":");
  if (owner !== uid) return null;
  return list.split(",").filter((x) => UUID.test(x)).slice(0, MAX);
}

/** After a save or unsave (server action only): update the cookie copy. */
export async function rememberDemoSaved(uid: string, id: string, save: boolean, inDb: () => Promise<string[]>): Promise<void> {
  if (!isDemo()) return;
  // First time: start from what the database holds (some sample people have a shortlist from the start).
  const now = (await read(uid)) ?? (await inDb());
  const next = save ? [id, ...now.filter((x) => x !== id)] : now.filter((x) => x !== id);
  (await cookies()).set(NAME, `${uid}:${next.slice(0, MAX).join(",")}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7,
  });
}

/** The ids to restore for this person, or null when there is nothing to do (not the demo, or no cookie yet). */
export async function demoSavedCopy(uid: string): Promise<string[] | null> {
  if (!isDemo()) return null;
  try {
    return await read(uid);
  } catch {
    return null; // cookies() outside a request (build, scripts)
  }
}
