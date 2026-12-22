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

// The signature also covers a fingerprint of the password hash: changing or resetting the password
// signs out every other browser (their cookies no longer verify).
// It also covers a session counter, so "Sign out on other phones" can end them without a password change.
const fingerprint = (stored: string | null, epoch: number) => createHash("sha256").update(`${stored ?? ""}#${epoch}`).digest("base64url");
const sessionSig = (uid: string, exp: string, stored: string | null, epoch: number) => sign(`${uid}.${exp}.${fingerprint(stored, epoch)}`);

function parseLocalCookie(value: string | undefined): { uid: string; exp: string; sig: string } | null {
  if (!value) return null;
  const [uid, exp, sig] = value.split(".");
  if (!uid || !exp || !sig || !/^[0-9a-f-]{36}$/.test(uid)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return { uid, exp, sig };
}

function sessionValid(c: { uid: string; exp: string; sig: string }, stored: string | null, epoch: number) {
  const expected = Buffer.from(sessionSig(c.uid, c.exp, stored, epoch));
  const given = Buffer.from(c.sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

async function setLocalCookie(uid: string, stored: string | null) {
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  const [row] = await asOwner((q) => q<{ session_epoch: number }>("select session_epoch from auth.users where id = $1", [uid]));
  (await cookies()).set(COOKIE, `${uid}.${exp}.${sessionSig(uid, exp, stored, row?.session_epoch ?? 0)}`, {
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
  const c = parseLocalCookie((await cookies()).get(COOKIE)?.value);
  if (!c) return null;
  const [row] = await asOwner((q) =>
    q<{ id: string; email: string; encrypted_password: string | null; session_epoch: number }>(
      "select id, email, encrypted_password, session_epoch from auth.users where id = $1", [c.uid]));
  return row && sessionValid(c, row.encrypted_password, row.session_epoch) ? { id: row.id, email: row.email } : null;
}

/**
 * True when the browser still carries a sign-in cookie that no longer opens an account here.
 * On the demo site this happens when the account was created on another demo server, or before
 * the demo restarted (its database is in memory). The login page says so instead of looking broken.
 */
export async function hasStaleSession(): Promise<boolean> {
  if (env().PREMSETU_MODE === "supabase") return false;
  if (!(await cookies()).get(COOKIE)?.value) return false;
  return !(await getUser());
}

export async function requireUser(next = "/me"): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export type AuthResult = { ok: true; userId: string; needsEmailConfirm?: boolean } | { ok: false; error: string };
/** Sign-up also says when the email already had an account (Supabase answers like a new sign-up, with no identities). */
export type SignUpResult = AuthResult | { ok: true; existing: true };

export async function signUp(email: string, password: string): Promise<SignUpResult> {
  const mail = email.trim().toLowerCase();
  if (env().PREMSETU_MODE === "supabase") {
    const { data, error } = await (await supabase()).auth.signUp({
      email: mail,
      password,
      options: { emailRedirectTo: `${env().SITE_URL.replace(/\/$/, "")}/auth/confirm?next=${encodeURIComponent("/me/edit?welcome=1")}` },
    });
    if (error || !data.user) return { ok: false, error: error?.message ?? "Could not create the account." };
    // With email confirmation on, Supabase hides that the email is taken: the user comes back with no identities.
    if (Array.isArray(data.user.identities) && data.user.identities.length === 0) return { ok: true, existing: true };
    return { ok: true, userId: data.user.id, needsEmailConfirm: !data.session };
  }
  const existing = await asOwner((q) => q("select 1 from auth.users where lower(email) = $1", [mail]));
  if (existing.length) return { ok: false, error: "An account with this email already exists. Log in instead." };
  const hash = await hashPassword(password);
  const [row] = await asOwner((q) =>
    q<{ id: string }>("insert into auth.users (email, encrypted_password) values ($1, $2) returning id", [mail, hash]),
  );
  await setLocalCookie(row!.id, hash);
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
  await setLocalCookie(row.id, row.encrypted_password);
  return { ok: true, userId: row.id };
}

// ── Forgotten password ──────────────────────────────────────────────────────
// Local mode: a stateless link token "<uid>.<expiry>.<sig>". The signature covers a fingerprint of the
// current password hash, so the link stops working once the password changes (single use) or after 1 hour.
const RESET_TTL = 60 * 60;
const resetSig = (uid: string, exp: number, stored: string | null) => sign(`reset:${uid}.${exp}.${fingerprint(stored, 0)}`);

async function storedHash(uid: string) {
  const [row] = await asOwner((q) => q<{ encrypted_password: string | null }>("select encrypted_password from auth.users where id = $1", [uid]));
  return row;
}

/** Returns the user id if the local reset token is genuine, unexpired and unused. */
async function checkResetToken(token: string): Promise<string | null> {
  const [uid, expRaw, sig] = token.split(".");
  if (!uid || !expRaw || !sig || !/^[0-9a-f-]{36}$/.test(uid) || !/^\d+$/.test(expRaw)) return null;
  const exp = Number(expRaw);
  if (exp < Date.now() / 1000) return null;
  const row = await storedHash(uid);
  if (!row) return null;
  const want = Buffer.from(resetSig(uid, exp, row.encrypted_password));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got) ? uid : null;
}

export type ResetRequest = { kind: "sent" } | { kind: "limited" } | { kind: "demo" };

/**
 * Sends a reset link if the email has an account. The answer never says whether it does.
 * At most 5 requests per email in 15 minutes (same counter table as logins, its own key).
 */
export async function requestPasswordReset(email: string, sendLink: (to: string, link: string) => Promise<void>): Promise<ResetRequest> {
  const mail = email.trim().toLowerCase();
  if (isDemo()) return { kind: "demo" };
  const key = createHash("sha256").update(`reset:${mail}`).digest("hex");
  if (!(await loginAllowed(key))) return { kind: "limited" };
  await noteLogin(key, false);
  const site = env().SITE_URL.replace(/\/$/, "");
  if (env().PREMSETU_MODE === "supabase") {
    await (await supabase()).auth.resetPasswordForEmail(mail, { redirectTo: `${site}/auth/confirm?next=/reset` });
    return { kind: "sent" };
  }
  const [row] = await asOwner((q) =>
    q<{ id: string; encrypted_password: string | null }>("select id, encrypted_password from auth.users where lower(email) = $1", [mail]));
  if (row) {
    const exp = Math.floor(Date.now() / 1000) + RESET_TTL;
    await sendLink(mail, `${site}/reset?token=${row.id}.${exp}.${resetSig(row.id, exp, row.encrypted_password)}`);
  }
  return { kind: "sent" };
}

/** Whether the reset page can show its form: a valid local token, or (Supabase) the session the email link opened. */
export async function resetAllowed(token: string | undefined): Promise<boolean> {
  if (env().PREMSETU_MODE === "supabase") return !!(await getUser());
  return !!token && !!(await checkResetToken(token));
}

/** Sets the new password and signs the person in. */
export async function resetPassword(token: string | undefined, password: string): Promise<boolean> {
  if (env().PREMSETU_MODE === "supabase") {
    const sb = await supabase();
    const { error } = await sb.auth.updateUser({ password });
    if (!error) await sb.auth.signOut({ scope: "others" });
    return !error;
  }
  const uid = token ? await checkResetToken(token) : null;
  if (!uid) return false;
  const hash = await hashPassword(password);
  await asOwner((q) => q("update auth.users set encrypted_password = $2 where id = $1", [uid, hash]));
  await setLocalCookie(uid, hash);
  return true;
}

/** Supabase mode: turns the code or token in an email link (confirm sign-up, reset password) into a session. */
export async function completeEmailLink(params: URLSearchParams): Promise<boolean> {
  if (env().PREMSETU_MODE !== "supabase") return false;
  const sb = await supabase();
  const code = params.get("code");
  if (code) return !(await sb.auth.exchangeCodeForSession(code)).error;
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  if (tokenHash && (type === "signup" || type === "recovery" || type === "email" || type === "email_change")) {
    return !(await sb.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  }
  return false;
}

/** Signed in: checks the current password (same lockout as logins), then sets the new one. */
export async function changePassword(userId: string, email: string, current: string, next: string): Promise<"ok" | "wrong" | "locked"> {
  const mail = email.trim().toLowerCase();
  const key = attemptKey(mail);
  if (!(await loginAllowed(key))) return "locked";
  if (env().PREMSETU_MODE === "supabase") {
    const sb = await supabase();
    const { data, error } = await sb.auth.signInWithPassword({ email: mail, password: current });
    await noteLogin(key, !error && data.user?.id === userId);
    if (error || data.user?.id !== userId) return "wrong";
    if ((await sb.auth.updateUser({ password: next })).error) return "wrong";
    await sb.auth.signOut({ scope: "others" });
    return "ok";
  }
  const row = await storedHash(userId);
  const ok = !!row && (await checkPassword(current, row.encrypted_password));
  await noteLogin(key, ok);
  if (!ok) return "wrong";
  const hash = await hashPassword(next);
  await asOwner((q) => q("update auth.users set encrypted_password = $2 where id = $1", [userId, hash]));
  await setLocalCookie(userId, hash);
  return "ok";
}

/** Checks your own password again before a step that cannot be undone. Wrong tries count towards the same lock as logins. */
export async function confirmPassword(userId: string, email: string, current: string): Promise<"ok" | "wrong" | "locked"> {
  const mail = email.trim().toLowerCase();
  const key = attemptKey(mail);
  if (!(await loginAllowed(key))) return "locked";
  if (env().PREMSETU_MODE === "supabase") {
    const sb = await supabase();
    const { data, error } = await sb.auth.signInWithPassword({ email: mail, password: current });
    const ok = !error && data.user?.id === userId;
    await noteLogin(key, ok);
    return ok ? "ok" : "wrong";
  }
  const row = await storedHash(userId);
  const ok = !!row && (await checkPassword(current, row.encrypted_password));
  await noteLogin(key, ok);
  return ok ? "ok" : "wrong";
}

/** Ends every other signed-in browser and phone; this one stays signed in. */
export async function signOutOthers(userId: string) {
  if (env().PREMSETU_MODE === "supabase") {
    await (await supabase()).auth.signOut({ scope: "others" });
    return;
  }
  const [row] = await asOwner((q) => q<{ encrypted_password: string | null }>(
    "update auth.users set session_epoch = session_epoch + 1 where id = $1 returning encrypted_password", [userId]));
  if (row) await setLocalCookie(userId, row.encrypted_password);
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
    // Never say "deleted" when it was not: an error here shows the error page and the account stays.
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw new Error(`account delete failed: ${error.message}`);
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
  const [row] = await asOwner((q) =>
    q<{ id: string; encrypted_password: string | null }>("select id, encrypted_password from auth.users where lower(email) = $1", [email]));
  if (!row) return false;
  await setLocalCookie(row.id, row.encrypted_password);
  return true;
}
