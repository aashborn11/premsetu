import type { Metadata } from "next";
import Link from "next/link";
import { Phone } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Pages, TeamHead } from "@/components/team";
import { phoneLabel } from "@/lib/fields";
import { refText } from "@/lib/ref";
import { requireAdmin } from "@/lib/session";
import { adminNumbers, adminPeople, PEOPLE_PAGE } from "@/lib/team";
import { GROUP_HINT, GROUPS, NEEDED_CHECKS, PRODUCT_NAME, STATUS, teamDay, type Group } from "@/lib/team-words";

export const metadata: Metadata = { title: "People · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PeoplePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [v, sp] = await Promise.all([requireAdmin(), searchParams]);
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const q = one("q").trim().slice(0, 60);
  const group: Group = GROUPS.find(([k]) => k === one("list"))?.[0] ?? "all";
  const gender = one("who") === "female" ? "female" as const : one("who") === "male" ? "male" as const : undefined;
  const page = Math.min(Math.max(Number.parseInt(one("page"), 10) || 1, 1), 1000);
  const [rows, n] = await Promise.all([adminPeople(v.id, { group, gender, q, page }), adminNumbers(v.id)]);
  const total = rows[0]?.total ?? 0;
  const link = (c: { list?: string; who?: string; page?: number }) => {
    const p = new URLSearchParams();
    const next = { list: group as string, who: gender ?? "", ...c };
    if (next.list !== "all") p.set("list", next.list);
    if (next.who) p.set("who", next.who);
    if (q) p.set("q", q);
    if (c.page && c.page > 1) p.set("page", String(c.page));
    return `/admin/people${p.size ? `?${p}` : ""}`;
  };
  // Lists with nobody in them stay out of the way, unless you are on one.
  const lists = GROUPS.filter(([k]) => (k !== "unchecked" || NEEDED_CHECKS.length) && (k === "all" || k === group || n[k] > 0));

  return (
    <div className="container-page py-8 grid gap-6">
      <TeamHead at="people" title={q ? `People matching “${q}”` : GROUPS.find(([k]) => k === group)![1]} q={q}>
        {q ? <p className="text-muted"><Link href="/admin/people">Show everyone</Link></p> : GROUP_HINT[group] && <p className="text-muted">{GROUP_HINT[group]}</p>}
      </TeamHead>

      <nav aria-label="Lists" className="flex flex-wrap gap-2">
        {lists.map(([k, label]) => (
          <Link key={k} href={link({ list: k })} aria-current={k === group ? "page" : undefined}
            className={`chip chip-sm no-underline text-ink ${k === group ? "!bg-rose-soft !border-rose !text-rose-ink" : ""}`}>{label} <span className="text-muted font-normal">{n[k]}</span></Link>
        ))}
        <span className="flex gap-2 sm:ml-auto">
          {([["", "All"], ["female", "Brides"], ["male", "Grooms"]] as const).map(([k, label]) => (
            <Link key={label} href={link({ who: k })} aria-current={(gender ?? "") === k ? "true" : undefined}
              className={`chip chip-sm no-underline text-ink ${(gender ?? "") === k ? "!bg-rose-soft !border-rose !text-rose-ink" : ""}`}>{label}</Link>
          ))}
        </span>
      </nav>

      <p className="text-sm text-muted" role="status">{q && total === 0 ? `Nobody matches “${q}”.` : `${total} ${total === 1 ? "person" : "people"}`}</p>
      {rows.length > 0 && (
        <ul className="card divide-y divide-line" aria-label="People">
          {rows.map((r) => (
            <li key={r.id} className="relative flex items-center gap-3 p-3 sm:px-4 hover:bg-sunken/50">
              <Avatar id={r.id} name={r.full_name} showPhoto={r.has_photo} size={48} version={r.updated_at} alt="" />
              <div className="grid min-w-0 grow gap-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Link href={`/admin/people/${r.id}`} className="font-semibold no-underline text-ink after:absolute after:inset-0">{r.full_name}, {r.age}</Link>
                  <span className={`badge ${STATUS[r.status]![1]}`}>{STATUS[r.status]![0]}</span>
                  {r.member && <span className="badge badge-ok">{r.plan ? PRODUCT_NAME[r.plan] : "Member"}{r.plan_until ? ` to ${teamDay(r.plan_until)}` : ""}</span>}
                  {r.status === "draft" && r.registered_at && <span className="badge badge-warn">Paid</span>}
                  {NEEDED_CHECKS.length > 0 && r.status === "approved" && r.checks < NEEDED_CHECKS.length && <span className="badge badge-muted">{r.checks} of {NEEDED_CHECKS.length} checks</span>}
                  {r.open_reports > 0 && <span className="badge badge-warn">{r.open_reports} open {r.open_reports === 1 ? "report" : "reports"}</span>}
                </p>
                <p className="text-sm text-muted">{[refText(r.ref), r.gender === "male" ? "Groom" : "Bride", r.city, r.managed_by !== "self" ? `run by ${r.managed_by}` : null, `joined ${teamDay(r.created_at)}`].filter(Boolean).join(" · ")}{r.phone && <> · <span className="whitespace-nowrap">{phoneLabel(r.phone)}</span></>}</p>
              </div>
              {r.phone && <a href={`tel:${r.phone}`} aria-label={`Call ${r.full_name}`} className="relative z-10 grid size-11 shrink-0 place-items-center rounded-full border border-line-strong text-rose hover:bg-rose-soft"><Phone size={18} aria-hidden="true" /></a>}
            </li>
          ))}
        </ul>
      )}
      <Pages page={page} size={PEOPLE_PAGE} total={total} href={(p) => link({ page: p })} />
    </div>
  );
}
