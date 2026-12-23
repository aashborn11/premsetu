import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { asService } from "./db";

/** The visitor's network address as the host sees it (Vercel sets x-real-ip and overwrites x-forwarded-for). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/** Limits per action. Windows are in seconds. */
// Network limits are set for shared mobile networks: in India many phones can share one address.
export const LIMITS = {
  signupIp: { max: 20, window: 60 * 60 },
  /** Failed logins only (see peekRate): good logins never use this up. */
  loginIp: { max: 30, window: 15 * 60 },
  forgotIp: { max: 10, window: 15 * 60 },
  report: { max: 10, window: 24 * 60 * 60 },
  interest: { max: 40, window: 24 * 60 * 60 },
  upiClaim: { max: 5, window: 60 * 60 },
  astroBurst: { max: 6, window: 60 },
  /** Live "Show 12 people" counts while filters change: generous, only stops scripted hammering. */
  countIp: { max: 240, window: 10 * 60 },
  /** Setu Sathi "please call me back": a few a day is plenty. */
  callback: { max: 3, window: 24 * 60 * 60 },
  /** "Ask the family": making a link, and answers from people with no account (a whole family can share one address). */
  familyLink: { max: 20, window: 24 * 60 * 60 },
  familyIp: { max: 200, window: 60 * 60 },
  /** Photo uploads: each one is resized and cleaned on the server, so scripted uploads are stopped. */
  photoUpload: { max: 30, window: 24 * 60 * 60 },
  /** Profile saves: a live profile goes back to the team on each change, so endless saves would flood review. */
  profileSave: { max: 60, window: 60 * 60 },
  /** Coming back from the payment page asks the gateway each time: a few checks per order are enough. */
  payReturn: { max: 20, window: 60 * 60 },
} as const;
export type LimitKind = keyof typeof LIMITS;

/**
 * Counts one try and says whether it is allowed. `who` is a user id or a network address; it is hashed
 * before it is stored. If the database cannot answer, the try is allowed (a limit must never lock everyone out).
 */
export async function takeRate(kind: LimitKind, who: string): Promise<boolean> {
  const { max, window } = LIMITS[kind];
  const key = createHash("sha256").update(`${kind}:${who}`).digest("hex");
  try {
    const [row] = await asService((q) => q<{ ok: boolean }>("select public.rate_take($1, $2, make_interval(secs => $3)) as ok", [key, max, window]));
    return row?.ok ?? true;
  } catch (e) {
    console.error("rate limit check failed", e);
    return true;
  }
}

/** Whether `who` is still under the limit, without counting a try. Pair with takeRate after a failure. */
export async function peekRate(kind: LimitKind, who: string): Promise<boolean> {
  const { max, window } = LIMITS[kind];
  const key = createHash("sha256").update(`${kind}:${who}`).digest("hex");
  try {
    const [row] = await asService((q) => q<{ ok: boolean }>("select public.rate_peek($1, $2, make_interval(secs => $3)) as ok", [key, max, window]));
    return row?.ok ?? true;
  } catch (e) {
    console.error("rate limit check failed", e);
    return true;
  }
}
