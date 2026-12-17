import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { createServerClient } from "@supabase/ssr";
import { env, isDemo } from "./env";
import { asOwner, asService } from "./db";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export type SessionUser = { id: string; email: string };

const COOKIE = "ps_session";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days
// Seeded demo accounts have no stored hash; in local mode they share this password.
const LOCAL_DEMO_PASSWORD = "PremSetu@123";

// ── Supabase mode ───────────────────────────────────────────────────────────
async function supabase() {
  const store = await cookies();
  const e = env();
  return createServerClient(e.NEXT_PUBLIC_SUPABASE_URL!, e.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a Server Component: cookies are read-only there. proxy.ts refreshes them.
        }
      },
    },
  });
}

// ── Local mode: HMAC-signed cookie "<uid>.<expiry>.<sig>" ────────────────────
function sign(payload: string) {
  return createHmac("sha256", env().SESSION_SECRET).update(payload).digest("base64url");
}

function readLocalCookie(value: string | undefined): string | null {
  if (!value) return null;
  const [uid, exp, sig] = value.split(".");
  if (!uid || !exp || !sig) return null;
  const expected = Buffer.from(sign(`${uid}.${exp}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return uid;
}

async function setLocalCookie(uid: string) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  (await cookies()).set(COOKIE, `${uid}.${exp}.${sign(`${uid}.${exp}`)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 32);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

async function checkPassword(pw: string, stored: string | null) {
  if (!stored) return pw === LOCAL_DEMO_PASSWORD;
  const [, salt, key] = stored.split("$");
  if (!salt || !key) return false;
  const got = await scrypt(pw, Buffer.from(salt, "base64"), 32);
  const want = Buffer.from(key, "base64");
  return got.length === want.length && timingSafeEqual(got, want);
}

// ── Public API ───────────────────────────────────────────────────────────────
export async function getUser(): Promise<SessionUser | null> {
  if (env().PREMSETU_MODE === "supabase") {
    const { data } = await (await supabase()).auth.getUser();
    return data.user ? { id: data.user.id, email: data.user.email ?? "" } : null;
  }
  const uid = readLocalCookie((await cookies()).get(COOKIE)?.value);
  if (!uid) return null;
  const rows = await asOwner((q) => q<{ id: string; email: string }>("select id, email from auth.users where id = $1", [uid]));
  return rows[0] ?? null;
}

export async function requireUser(next = "/me"): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export type AuthResult = { ok: true; userId: string; needsEmailConfirm?: boolean } | { ok: false; error: string };

export async function signUp(email: string, password: string): Promise<AuthResult> {
  const mail = email.trim().toLowerCase();
  if (env().PREMSETU_MODE === "supabase") {
    const { data, error } = await (await supabase()).auth.signUp({
      email: mail,
      password,
      options: { emailRedirectTo: `${env().SITE_URL}/me` },
    });
    if (error || !data.user) return { ok: false, error: error?.message ?? "Could not create the account." };
    return { ok: true, userId: data.user.id, needsEmailConfirm: !data.session };
  }
  const existing = await asOwner((q) => q("select 1 from auth.users where lower(email) = $1", [mail]));
  if (existing.length) return { ok: false, error: "An account with this email already exists. Log in instead." };
  const hash = await hashPassword(password);
  const [row] = await asOwner((q) =>
    q<{ id: string }>("insert into auth.users (email, encrypted_password) values ($1, $2) returning id", [mail, hash]),
  );
  await setLocalCookie(row!.id);
  return { ok: true, userId: row!.id };
}

/** After 5 wrong passwords for one email in 15 minutes, refuse logins for it until the window passes. */
const LOCKED = "Too many wrong passwords. Please wait 15 minutes and try again.";
const attemptKey = (mail: string) => createHash("sha256").update(`login:${mail}`).digest("hex");
const loginAllowed = (key: string) =>
  asService(async (q) => (await q<{ ok: boolean }>("select public.login_allowed($1) as ok", [key]))[0]?.ok ?? false);
const noteLogin = (key: string, ok: boolean) => asService((q) => q("select public.note_login($1, $2)", [key, ok]));

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const mail = email.trim().toLowerCase();
  const key = attemptKey(mail);
  if (!(await loginAllowed(key))) return { ok: false, error: LOCKED };
  const res = await checkCredentials(mail, password);
  await noteLogin(key, res.ok);
  return res;
}

async function checkCredentials(mail: string, password: string): Promise<AuthResult> {
  const fail: AuthResult = { ok: false, error: "That email and password don't match." };
  if (env().PREMSETU_MODE === "supabase") {
    const { data, error } = await (await supabase()).auth.signInWithPassword({ email: mail, password });
    if (error || !data.user) return fail;
    return { ok: true, userId: data.user.id };
  }
  const [row] = await asOwner((q) =>
    q<{ id: string; encrypted_password: string | null }>(
      "select id, encrypted_password from auth.users where lower(email) = $1",
      [mail],
    ),
  );
  if (!row || !(await checkPassword(password, row.encrypted_password))) return fail;
  await setLocalCookie(row.id);
  return { ok: true, userId: row.id };
}

export async function signOut() {
  if (env().PREMSETU_MODE === "supabase") {
    await (await supabase()).auth.signOut();
    return;
  }
  (await cookies()).delete(COOKIE);
}

// ── Two-step login for admins (Supabase TOTP) ───────────────────────────────
// Local mode has no second factor; admin pages show that clearly instead.
export type MfaState =
  | { mode: "local" }
  | { mode: "supabase"; level: "aal1" | "aal2"; factorId: string | null };

export async function mfaState(): Promise<MfaState> {
  if (env().PREMSETU_MODE !== "supabase") return { mode: "local" };
  const sb = await supabase();
  const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  const { data: factors } = await sb.auth.mfa.listFactors();
  const verified = factors?.totp?.find((f) => f.status === "verified") ?? null;
  return { mode: "supabase", level: aal?.currentLevel === "aal2" ? "aal2" : "aal1", factorId: verified?.id ?? null };
}

export async function mfaEnroll(): Promise<{ factorId: string; qrSvg: string; secret: string } | { error: string }> {
  const sb = await supabase();
  const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `PremSetu admin ${Date.now()}` });
  if (error || !data) return { error: error?.message ?? "Could not start set-up." };
  return { factorId: data.id, qrSvg: data.totp.qr_code, secret: data.totp.secret };
}

export async function mfaVerify(factorId: string, code: string): Promise<boolean> {
  const sb = await supabase();
  const { data: ch, error } = await sb.auth.mfa.challenge({ factorId });
  if (error || !ch) return false;
  const { error: vErr } = await sb.auth.mfa.verify({ factorId, challengeId: ch.id, code });
  return !vErr;
}

/** Deletes the login itself; the database cascades to the profile and everything linked. */
export async function deleteAccount(userId: string) {
  if (env().PREMSETU_MODE === "supabase") {
    const { createClient } = await import("@supabase/supabase-js");
    const admin = createClient(env().NEXT_PUBLIC_SUPABASE_URL!, env().SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false },
    });
    await admin.auth.admin.deleteUser(userId);
  } else {
    await asOwner((q) => q("delete from auth.users where id = $1", [userId]));
  }
  await signOut();
}

// ── Demo site only: one-tap sign-in as a sample account ─────────────────────
/** The sample accounts a visitor may try on the public demo, in the order shown. */
export const DEMO_ACCOUNTS = ["rohan@premsetu.test", "aditi@premsetu.test", "arjun@premsetu.test", "admin@premsetu.test"] as const;

/** Signs in as a sample account without a password. Refuses unless this is the demo site. */
export async function demoSignIn(email: string): Promise<boolean> {
  if (!isDemo() || env().PREMSETU_MODE !== "local" || !(DEMO_ACCOUNTS as readonly string[]).includes(email)) return false;
  const [row] = await asOwner((q) => q<{ id: string }>("select id from auth.users where lower(email) = $1", [email]));
  if (!row) return false;
  await setLocalCookie(row.id);
  return true;
}
