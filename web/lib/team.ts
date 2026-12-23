import "server-only";
import { asUser } from "./db";
import { parseRef } from "./ref";
import type { CheckKind } from "./team-words";
import type { ReviewReply } from "./review";
import type { Product } from "./plans";

/** The team's side of the site (/admin). Every query runs as the signed-in team member and the database answers the team only. */

export type TeamRow = {
  id: string; ref: number; full_name: string; gender: "male" | "female"; age: number; city: string | null; state: string | null;
  status: "draft" | "pending_review" | "approved" | "hidden"; managed_by: string; has_photo: boolean; created_at: string; updated_at: string;
  registered_at: string | null; plan: string | null; plan_until: string | null; member: boolean; checks: number; open_reports: number;
  phone: string | null; total: number;
};
export const PEOPLE_PAGE = 30;

export async function adminPeople(uid: string, f: { group: string; gender?: "male" | "female"; q?: string; page: number }): Promise<TeamRow[]> {
  const raw = (f.q ?? "").trim().slice(0, 60);
  const like = raw.length >= 2 ? `%${raw.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null;
  return asUser(uid, (q) => q<TeamRow>(
    `select id, ref, full_name, gender, age, city, state, status, managed_by, has_photo, created_at::text, updated_at::text, registered_at::text,
            plan, plan_until::text, member, checks, open_reports, phone, total
       from public.admin_people($1, $2, $3, $4, $5, $6, $7)`,
    [f.group, f.gender ?? null, like, raw.replace(/\D/g, ""), parseRef(raw), PEOPLE_PAGE, (f.page - 1) * PEOPLE_PAGE]));
}

export type TeamNumbers = Record<"all" | "new" | "unfinished" | "paid" | "waiting" | "live" | "hidden" | "unchecked" | "noplan" | "ending" | "sathi"
  | "brides" | "grooms" | "members" | "matches7" | "interests7" | "paid30", number>;

export async function adminNumbers(uid: string): Promise<TeamNumbers> {
  const [r] = await asUser(uid, (q) => q<{ j: TeamNumbers }>(`select public.admin_numbers() as j`));
  return r!.j;
}

export type TeamPayment = { order: string; provider: string; product: string; amount: number; status: "created" | "paid" | "failed"; created: string; paid: string | null;
  utr: string | null; note: string | null; refunded: string | null; refund_note: string | null };
export type TeamPerson = Omit<TeamRow, "total"> & {
  contact_hidden: boolean; active_days: number | null; missing: { city: boolean; about: boolean; photo: boolean };
  done: Partial<Record<CheckKind, string>>;
  notes: { id: string; body: string; at: string; by: string | null }[];
  payments: TeamPayment[];
  reports: { id: string; reason: string; at: string; closed: string | null; by: string; by_id: string }[];
  reported_others: number; asked: ReviewReply | null; sent: number; received: number; matches: number; blocked_by: number;
};

export async function adminPerson(uid: string, id: string): Promise<TeamPerson | null> {
  const [r] = await asUser(uid, (q) => q<{ j: TeamPerson | null }>(`select public.admin_person($1) as j`, [id]));
  return r?.j ?? null;
}

/** Which checks are ticked, for the people in the review queue. */
export async function adminChecks(uid: string, ids: string[]): Promise<Map<string, Set<string>>> {
  if (!ids.length) return new Map();
  const rows = await asUser(uid, (q) => q<{ user_id: string; kind: string }>(
    `select user_id, kind from public.team_checks where user_id = any($1::uuid[])`, [ids]));
  const out = new Map<string, Set<string>>();
  for (const r of rows) out.set(r.user_id, (out.get(r.user_id) ?? new Set()).add(r.kind));
  return out;
}

export type LogRow = { at: string; action: string; detail: Record<string, unknown> | null; who: string; target_id: string | null; target: string | null; total: number };
export const LOG_PAGE = 50;
export async function adminLog(uid: string, f: { person?: string; teamOnly?: boolean; page?: number; size?: number }): Promise<LogRow[]> {
  const size = f.size ?? LOG_PAGE;
  return asUser(uid, (q) => q<LogRow>(
    `select at::text, action, detail, who, target_id, target, total from public.admin_log($1, $2, $3, $4)`,
    [f.person ?? null, f.teamOnly ?? false, size, ((f.page ?? 1) - 1) * size]));
}

export type MoneyRow = { order: string; user_id: string | null; name: string | null; provider: string; product: string; amount: number; status: "created" | "paid" | "failed";
  at: string; refunded: string | null };
export type MoneyMonth = { month: string; payments: number; paid: number; refunded: number };

/** Payments of one month (India time), and what each of the last 12 months brought in. The payments table's own rules let only the team read them all. */
export async function adminMoney(uid: string, month: string) {
  return asUser(uid, async (q) => {
    const rows = await q<MoneyRow>(
      `select y.provider_order_id as order, y.user_id, p.full_name as name, y.provider, y.product, y.amount_paise as amount, y.status::text as status,
              coalesce(y.paid_at, y.created_at)::text as at, y.refunded_at::text as refunded
         from public.payments y left join public.profiles p on p.id = y.user_id
        where public.is_admin() and to_char(coalesce(y.paid_at, y.created_at) at time zone 'Asia/Kolkata', 'YYYY-MM') = $1
        order by coalesce(y.paid_at, y.created_at) desc limit 500`, [month]);
    const months = await q<MoneyMonth>(
      `select to_char(paid_at at time zone 'Asia/Kolkata', 'YYYY-MM') as month, count(*)::int as payments, sum(amount_paise)::int as paid,
              coalesce(sum(amount_paise) filter (where refunded_at is not null), 0)::int as refunded
         from public.payments where public.is_admin() and status = 'paid' group by 1 order by 1 desc limit 12`);
    return { rows, months };
  });
}

export const adminSetCheck = (uid: string, id: string, kind: CheckKind, done: boolean) =>
  asUser(uid, (q) => q(`select public.admin_set_check($1, $2, $3)`, [id, kind, done]));
export const adminAddNote = (uid: string, id: string, body: string) => asUser(uid, (q) => q(`select public.admin_add_note($1, $2)`, [id, body]));
export const adminRemoveNote = (uid: string, note: string) => asUser(uid, (q) => q(`select public.admin_remove_note($1)`, [note]));

/** Money the team took by hand. True when it was recorded and switched on. */
export async function adminRecordPayment(uid: string, id: string, product: Product, amountPaise: number, note: string | null): Promise<boolean> {
  const [r] = await asUser(uid, (q) => q<{ o: string | null }>(`select public.admin_record_payment($1, $2, $3, $4) as o`, [id, product, amountPaise, note]));
  return !!r?.o;
}
export const adminRefund = (uid: string, order: string, note: string | null) => asUser(uid, (q) => q(`select public.admin_refund_payment($1, $2)`, [order, note]));
