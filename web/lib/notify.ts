import "server-only";
import { asOwner, asService } from "./db";
import { env } from "./env";
import { sendMail } from "./mail";
import { buildSecurityMail } from "./mail-text";
import { buildCallbackAlert, buildDigestMail, buildMail, buildMemberMail, buildReviewMail, buildUpiAlert, type MailKind, type Person, type ReviewNews } from "./mail-text";
import { rupees } from "./fields";
import { refText } from "./ref";

// Emails about interests. Runs after the response has gone (next/server `after`), so a slow or
// failing mail service never slows or breaks the page. Reads with the service role because it
// needs the *other* person's email address, which no user may ever read; it is only used here
// to send, never returned anywhere. Only the facts on the public card go into the email.

async function emailOf(uid: string): Promise<string | null> {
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
  const other: Person = { firstName: r.first_name, age: r.age, city: r.city };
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

/** "Your membership is on". Never throws. */
export async function notifyMemberSafely(uid: string) {
  try {
    const to = await emailOf(uid);
    if (to) await sendMail(buildMemberMail(to, env().SITE_URL));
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

/** Daily job: one reminder per person with interest waiting over a day (at most every 3 days). Returns how many went. */
export async function sendDigests(): Promise<number> {
  const due = await asService((q) => q<{ user_id: string; waiting: number }>(`select user_id, waiting from public.digest_due(500)`));
  let sent = 0;
  for (const d of due) {
    try {
      const to = await emailOf(d.user_id);
      if (!to) continue;
      await sendMail(buildDigestMail(to, d.waiting, env().SITE_URL));
      await asService((q) => q(`select public.digest_sent($1)`, [d.user_id]));
      sent++;
    } catch (e) {
      console.error("[digest] one reminder failed:", (e as Error).message);
    }
  }
  return sent;
}
