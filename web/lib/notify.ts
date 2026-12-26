import { cityText } from "./words";
import "server-only";
import { asOwner, asService } from "./db";
import { env } from "./env";
import { sendMail } from "./mail";
import { buildSecurityMail } from "./mail-text";
import { buildCallbackAlert, buildDigestMail, buildMail, buildMemberMail, buildPeopleMail, buildPlanEndMail, buildRegisteredMail, buildReviewMail, buildTeamAlert, buildUpiAlert, type Mail, type MailKind, type Person, type ReviewNews } from "./mail-text";
import { rupees } from "./fields";
import { refText } from "./ref";

// Emails about interests. Runs after the response has gone (next/server `after`), so a slow or
// failing mail service never slows or breaks the page. Reads with the service role because it
// needs the *other* person's email address, which no user may ever read; it is only used here
// to send, never returned anywhere (emailOf also answers the team on /admin/people, after requireAdmin). Only the facts on the public card go into the email.

export async function emailOf(uid: string): Promise<string | null> {
  if (env().PREMSETU_MODE === "supabase") {
    const { createClient } = await import("@supabase/supabase-js");
    const e = env();
    const admin = createClient(e.NEXT_PUBLIC_SUPABASE_URL!, e.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
    const { data } = await admin.auth.admin.getUserById(uid);
    return data.user?.email ?? null;
  }
  const [r] = await asOwner((q) => q<{ email: string }>("select email from auth.users where id = $1", [uid]));
  return r?.email ?? null;
}

type Row = { recipient: string; wants: boolean; first_name: string; age: number; city: string | null };

/** kind "interest": tell `to` that `from` sent interest. kind "match": tell `from` that `to` said yes. */
async function notify(kind: MailKind, fromId: string, toId: string) {
  const [recipientId, otherId] = kind === "interest" ? [toId, fromId] : [fromId, toId];
  const wanted = kind === "interest" ? "pending" : "accepted";
  const [r] = await asService((q) => q<Row>(
    `select r.id as recipient,
            coalesce(ep.on_interest, true) as wants,
            split_part(o.full_name, ' ', 1) as first_name,
            date_part('year', age(o.date_of_birth))::int as age,
            o.city
       from public.interests i
       join public.profiles r on r.id = $1
       join public.profiles o on o.id = $2
       left join public.email_prefs ep on ep.id = r.id
      where i.from_id = $3 and i.to_id = $4 and i.status = $5::public.interest_status`,
    [recipientId, otherId, fromId, toId, wanted]));
  if (!r || !r.wants) return;
  const to = await emailOf(recipientId);
  if (!to) return;
  const other: Person = { firstName: r.first_name, age: r.age, city: r.city, cityHi: cityText("hi", r.city) };
  await sendMail(buildMail(kind, to, other, env().SITE_URL));
}

/** Never throws: an email problem must not become the member's problem. */
export async function notifySafely(kind: MailKind, fromId: string, toId: string) {
  try {
    await notify(kind, fromId, toId);
  } catch (e) {
    console.error(`[notify] ${kind} email failed:`, (e as Error).message);
  }
}

/** "Your password was changed" or "your account was deleted". Pass the address when the account is already gone. Never throws. */
export async function notifySecuritySafely(kind: "password" | "deleted", uid: string, address?: string) {
  try {
    const to = address ?? (await emailOf(uid));
    if (to) await sendMail(buildSecurityMail(to, env().SITE_URL, kind));
  } catch (e) {
    console.error(`[notify] security (${kind}) email failed:`, (e as Error).message);
  }
}

/** "Your membership is on", or "we have your registration fee" when no plan is running. Never throws. */
export async function notifyMemberSafely(uid: string) {
  try {
    const to = await emailOf(uid);
    if (!to) return;
    const [r] = await asService((q) => q<{ on: boolean }>(`select public.is_member($1) as on`, [uid]));
    await sendMail((r?.on ? buildMemberMail : buildRegisteredMail)(to, env().SITE_URL));
  } catch (e) {
    console.error("[notify] member email failed:", (e as Error).message);
  }
}

/** The team's answer on a profile: live, changes live, or sent back. Always sent: it is about their own profile. Never throws. */
export async function notifyReviewSafely(uid: string, news: ReviewNews) {
  try {
    const to = await emailOf(uid);
    if (to) await sendMail(buildReviewMail(to, env().SITE_URL, news));
  } catch (e) {
    console.error(`[notify] review (${news}) email failed:`, (e as Error).message);
  }
}

/** Tells the team a UPI payment is waiting to be checked (only if ADMIN_EMAIL is set). Never throws. */
export async function notifyUpiClaimSafely(uid: string, utr: string, amountPaise: number) {
  try {
    const to = env().ADMIN_EMAIL;
    if (!to) return;
    const [p] = await asService((q) => q<{ full_name: string }>(`select full_name from public.profiles where id = $1`, [uid]));
    await sendMail(buildUpiAlert(to, env().SITE_URL, p?.full_name ?? "Someone", utr, rupees(amountPaise)));
  } catch (e) {
    console.error("[notify] UPI alert failed:", (e as Error).message);
  }
}

/** Tells the team about a report (every time), or that the review queue is no longer empty (only then, so a busy day is not
    a full inbox). Needs ADMIN_EMAIL. Never throws. */
export async function notifyTeamSafely(kind: "report" | "review") {
  try {
    const to = env().ADMIN_EMAIL;
    if (!to) return;
    const [r] = await asService((q) => q<{ n: number }>(kind === "report"
      ? `select count(*)::int as n from public.reports where resolved_at is null`
      : `select count(*)::int as n from public.profiles where status = 'pending_review'`));
    const n = r?.n ?? 0;
    if (kind === "report" ? n > 0 : n === 1) await sendMail(buildTeamAlert(to, env().SITE_URL, kind, n));
  } catch (e) {
    console.error(`[notify] team (${kind}) alert failed:`, (e as Error).message);
  }
}

/** Emails the team that a Setu Sathi family wants a call back. Never throws. */
export async function notifyCallbackSafely(uid: string) {
  try {
    const to = env().ADMIN_EMAIL;
    if (!to) return;
    const [p] = await asService((q) => q<{ full_name: string; ref: number }>(`select full_name, ref from public.profiles where id = $1`, [uid]));
    if (!p) return;
    await sendMail(buildCallbackAlert(to, env().SITE_URL, p.full_name, refText(p.ref)));
  } catch (e) {
    console.error("[notify] call-back alert failed:", (e as Error).message);
  }
}

/** Sends one email per row that is due and marks it sent. One failing address does not stop the rest. */
async function sendEach<R extends { user_id: string }>(what: string, due: R[], build: (to: string, r: R) => Mail, mark: [sql: string, params: (r: R) => unknown[]]): Promise<number> {
  let sent = 0;
  for (const r of due) {
    try {
      const to = await emailOf(r.user_id);
      if (!to) continue;
      await sendMail(build(to, r));
      await asService((q) => q(mark[0], mark[1](r)));
      sent++;
    } catch (e) {
      console.error(`[daily] one ${what} email failed:`, (e as Error).message);
    }
  }
  return sent;
}

/** The daily job: interest waiting over a day (at most every 3 days), plans that end within a week (once), and, for members
    who switched it on, new people who fit (once a week). Returns how many of each went. */
export async function sendDaily(): Promise<{ interest: number; plans: number; people: number }> {
  const site = env().SITE_URL;
  const [waiting, ending, people] = await asService(async (q) => [
    await q<{ user_id: string; waiting: number }>(`select user_id, waiting from public.digest_due(500)`),
    await q<{ user_id: string; plan: "silver" | "gold" | "setu_sathi"; until: string }>(`select user_id, plan, until from public.plan_end_due()`),
    await q<{ user_id: string; fresh: number }>(`select user_id, fresh from public.people_due()`),
  ] as const);
  return {
    interest: await sendEach("reminder", waiting, (to, r) => buildDigestMail(to, r.waiting, site), [`select public.digest_sent($1)`, (r) => [r.user_id]]),
    plans: await sendEach("plan", ending, (to, r) => buildPlanEndMail(to, r.plan, r.until, site), [`select public.mail_sent($1, $2)`, (r) => [r.user_id, r.until]]),
    people: await sendEach("weekly", people, (to, r) => buildPeopleMail(to, r.fresh, site), [`select public.mail_sent($1)`, (r) => [r.user_id]]),
  };
}
