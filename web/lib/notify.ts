import "server-only";
import { asOwner, asService } from "./db";
import { env } from "./env";
import { sendMail } from "./mail";
import { buildMail, type MailKind, type Person } from "./mail-text";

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
