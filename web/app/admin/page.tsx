import type { Metadata } from "next";
import { refText } from "@/lib/ref";
import Link from "next/link";
import { Check, ChevronDown, MessageCircle, Phone } from "lucide-react";
import { REASON_ADMIN, REVIEW_REASONS } from "@/lib/review";
import { adminBabaToday, adminCallbacks, adminQueue, adminReports, adminUpiQueue, extraPhotos, visiblePhones } from "@/lib/data";
import { adminChecks, adminLog, adminNumbers } from "@/lib/team";
import { NEEDED_CHECKS, PRODUCT_NAME, teamWhen as when } from "@/lib/team-words";
import { CheckTicks, LogList, TeamHead } from "@/components/team";
import { ConfirmButton } from "@/components/confirm-button";
import { PhotoStrip } from "@/components/photo-strip";
import { mfaState } from "@/lib/auth";
import { DIETS, heightLabel, label, MARITAL, phoneLabel, rupees, whatsappLink } from "@/lib/fields";
import { requireAdmin } from "@/lib/session";
import { adminCallbackAction, adminReportAction, adminStatusAction, adminUpiAction } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { SubmitButton } from "@/components/submit-button";
import { translator, type Key } from "@/lib/i18n-dict";

const tEn = translator("en");

export const metadata: Metadata = { title: "Today · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";


/** Plain names for the parts of a profile, for "Changed:" in the review queue. */
const CHANGE_LABEL: Record<string, string> = {
  full_name: "Name", about: "About", prompts: "Answers", photo_path: "Photo", religion: "Religion", community: "Community",
  mother_tongue: "Mother tongue", city: "City", state: "State", education: "Education", profession: "Work",
  annual_income_lakh: "Income", height_cm: "Height", marital_status: "Marital status", diet: "Diet", family_type: "Family type",
  smokes: "Smoking", drinks: "Drinking", moves: "Moving city",
  manglik: "Manglik", managed_by: "Created by", father_work: "Father's work", mother_work: "Mother's work",
  brothers: "Brothers", sisters: "Sisters", date_of_birth: "Date of birth", gender: "Gender", seeking: "Looking for",
};

export default async function AdminPage() {
  const v = await requireAdmin();
  const [queue, reports, n, mfa, upi, baba, calls, log] = await Promise.all([adminQueue(v.id), adminReports(v.id), adminNumbers(v.id), mfaState(), adminUpiQueue(v.id), adminBabaToday(), adminCallbacks(v.id), adminLog(v.id, { teamOnly: true, size: 6 })]);
  const ids = queue.map((p) => p.id);
  const [checks, phones, extraList] = await Promise.all([adminChecks(v.id, ids), visiblePhones(v.id, ids), Promise.all(ids.map((id) => extraPhotos(v.id, id)))]);
  const extras = new Map(ids.map((id, i) => [id, extraList[i]!] as const));

  const clear = [
    reports.length === 0 && "No open reports", upi.length === 0 && "No UPI payments to check",
    calls.length === 0 && "No one waiting for a call", queue.length === 0 && "No profiles to review",
  ].filter((x) => x !== false);
  const todo = ([[reports.length, "report", "reports", "#reports"], [upi.length, "UPI payment", "UPI payments", "#upi"], [calls.length, "call back", "call backs", "#callbacks"],
    [queue.length, "profile to review", "profiles to review", "#queue"]] as const).filter(([c]) => c > 0);
  const waiting = todo.reduce((a, [c]) => a + c, 0);
  // Families worth a call today, from the lists on People. Only the ones with someone in them.
  const chase = ([["paid", "paid but has not sent the profile in", "paid but have not sent the profile in"], ["ending", "has a plan that ends within 14 days", "have plans that end within 14 days"], ["unchecked", "is live with checks missing", "are live with checks missing"]] as const)
    .filter(([k]) => n[k] > 0 && (k !== "unchecked" || NEEDED_CHECKS.length > 0));

  return (
    <div className="container-page py-8 grid gap-8">
      <TeamHead at="today" title={waiting ? `${waiting} ${waiting === 1 ? "thing needs" : "things need"} you` : "Nothing is waiting"} waiting={waiting}>
        {todo.length > 0 && <p className="flex flex-wrap gap-x-4 gap-y-1">{todo.map(([c, one, many, href]) => <a key={href} href={href} className="font-semibold">{c} {c === 1 ? one : many}</a>)}</p>}
        {mfa.mode === "local" && <p className="notice notice-warn text-sm mt-2">Two-step sign-in is off here because this is a test copy. On the real site every team account needs it.</p>}
      </TeamHead>

      {/* What needs a person comes first: safety, then money, then calls, then new profiles. */}
      {reports.length > 0 && (
      <section className="grid gap-3" aria-labelledby="reports">
        <h2 id="reports" className="text-xl font-semibold scroll-mt-2">Open reports</h2>
          <ul className="card divide-y divide-line">
            {reports.map((r) => (
              <li key={r.id} className="p-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-start">
                <div className="grid gap-1">
                  <p>
                    <Link href={`/admin/people/${r.reported_id}`} className="font-semibold">{r.name}</Link>{" "}
                    <span className="text-sm text-muted">· {when(r.created_at)} · profile {r.status.replace("_", " ")}</span>
                    {r.same > 1 && <span className="badge badge-warn ml-2">{r.same} open reports</span>}
                  </p>
                  <p>{r.reason}</p>
                </div>
                <form action={adminReportAction} className="flex flex-wrap gap-2 items-center">
                  <input type="hidden" name="id" value={r.id} />
                  <label htmlFor={`rnote-${r.id}`} className="sr-only">Note</label>
                  <input id={`rnote-${r.id}`} name="note" className="input w-40" maxLength={300} placeholder="Note" />
                  <SubmitButton name="decision" value="dismiss" className="btn btn-secondary" pending="…">Dismiss</SubmitButton>
                  <SubmitButton name="decision" value="hide" className="btn btn-danger" pending="…">Hide profile</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
      </section>
      )}

      {upi.length > 0 && (
      <section id="upi" className="grid gap-3 scroll-mt-2" aria-labelledby="upi-title">
        <h2 id="upi-title" className="text-xl font-semibold">UPI payments to check</h2>
        <p className="text-muted text-sm">Find each UTR in the bank statement first. Confirm switches membership on and emails the member. Refuse shows your note to the member, who can send a corrected UTR.</p>
          <ul className="card divide-y divide-line" aria-label="UPI payments waiting">
            {upi.map((y) => (
              <li key={y.order} className="p-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
                <div className="grid gap-1">
                  <p>
                    {y.user_id ? <Link href={`/admin/people/${y.user_id}`} className="font-semibold">{y.name}</Link> : <span className="text-muted">Deleted account</span>}
                    {" "}<span className="font-semibold">{rupees(y.amount_paise)}</span>
                    {" "}<span className="badge badge-muted">{PRODUCT_NAME[y.product] ?? y.product}</span>
                  </p>
                  <p className="text-sm">UTR <span className="font-mono font-semibold select-all">{y.utr}</span></p>
                  <p className="text-sm text-muted">{[when(y.claimed_at), phoneLabel(y.phone)].filter(Boolean).join(" · ")}</p>
                </div>
                <form action={adminUpiAction} className="flex flex-wrap gap-2 items-center">
                  <input type="hidden" name="order" value={y.order} />
                  <label htmlFor={`unote-${y.order}`} className="sr-only">Note for the member</label>
                  <input id={`unote-${y.order}`} name="note" className="input w-60" maxLength={300} placeholder="Note (shown if refused)" />
                  <SubmitButton name="decision" value="confirm" className="btn btn-primary" pending="…">Confirm paid</SubmitButton>
                  <SubmitButton name="decision" value="refuse" className="btn btn-danger" pending="…">Refuse</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
      </section>
      )}

      {calls.length > 0 && (
      <section id="callbacks" className="grid gap-3 scroll-mt-2" aria-labelledby="cb-title">
        <h2 id="cb-title" className="text-xl font-semibold">Setu Sathi families to call back</h2>
          <ul className="card divide-y divide-line" aria-label="Families waiting for a call">
            {calls.map((c) => (
              <li key={c.id} className="p-4 flex flex-wrap gap-3 items-center justify-between">
                <div className="grid gap-1">
                  <p><Link href={`/admin/people/${c.user_id}`} className="font-semibold">{c.name}</Link> <span className="text-sm text-muted">{refText(c.ref)}{c.managed_by !== "self" ? ` · run by ${c.managed_by}` : ""}</span></p>
                  <p className="text-sm text-muted">{when(c.at)}{c.phone ? <> · <a href={`tel:${c.phone}`} className="font-semibold">{phoneLabel(c.phone)}</a></> : " · no phone saved"}</p>
                </div>
                <form action={adminCallbackAction}>
                  <input type="hidden" name="id" value={c.id} />
                  <SubmitButton className="btn btn-secondary" pending="…">Called, mark done</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
      </section>
      )}

      {queue.length > 0 && (
      <section className="grid gap-4" aria-labelledby="queue">
        <h2 id="queue" className="text-xl font-semibold scroll-mt-2">Profiles to review</h2>
        <p className="text-sm text-muted">The one waiting longest is first.</p>
        {queue.map((p) => (
          <article key={p.id} className="card p-5 grid gap-4 md:grid-cols-[auto_1fr_16rem]">
            <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path} size={120} rounded="card" version={p.updated_at} />
            <div className="grid gap-2 content-start">
              <h3 className="font-semibold text-lg">
                <Link href={`/admin/people/${p.id}`}>{p.full_name}</Link>, {p.age} · {p.gender === "male" ? "Man" : "Woman"}
              </h3>
              <p className="text-sm text-muted">
                {[p.city, p.state, p.religion, p.community, p.mother_tongue, label(MARITAL, p.marital_status), heightLabel(p.height_cm), p.education, p.profession, label(DIETS, p.diet)].filter(Boolean).join(" · ")}
              </p>
              {p.review_changes && (
                <p className="text-sm flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold">Edited live profile. Changed:</span>
                  {p.review_changes.length === 0 ? <span className="text-muted">nothing visible</span>
                    : p.review_changes.map((k) => <span key={k} className="badge badge-warn">{CHANGE_LABEL[k] ?? k.replace(/_/g, " ")}</span>)}
                </p>
              )}
              {p.asked && (
                <p className="text-sm rounded-xl bg-warn-soft px-3 py-2">
                  <span className="font-semibold">Sent back {when(p.asked.at)}. We asked for:</span>{" "}
                  {[...p.asked.reasons.map((r) => REASON_ADMIN[r]), p.asked.message].filter(Boolean).join(" · ") || "another look"}
                </p>
              )}
              {(p.father_work || p.mother_work || p.brothers != null || p.sisters != null) && (
                <p className="text-sm text-muted">Family: {[p.father_work && `father ${p.father_work}`, p.mother_work && `mother ${p.mother_work}`,
                  p.brothers != null && `${p.brothers} brother(s)`, p.sisters != null && `${p.sisters} sister(s)`].filter(Boolean).join(" · ")}</p>
              )}
              {(p.smokes || p.drinks || p.moves) && (
                <p className="text-sm text-muted">Habits and plans: {[p.smokes && `smoking: ${tEn(`hb.${p.smokes}` as Key).toLowerCase()}`, p.drinks && `drinking: ${tEn(`hb.${p.drinks}` as Key).toLowerCase()}`,
                  p.moves && `moving city: ${tEn(`mv.${p.moves}` as Key).toLowerCase()}`].filter(Boolean).join(" · ")}</p>
              )}
              {p.about && <p className="whitespace-pre-line">{p.about}</p>}
              {(p.prompts ?? []).length > 0 && (
                <dl className="grid gap-1.5 text-sm">
                  {p.prompts.map((x) => (
                    <div key={x.q}><dt className="font-semibold text-muted">{tEn(`pq.${x.q}` as Key)}</dt><dd className="whitespace-pre-line">{x.a}</dd></div>
                  ))}
                </dl>
              )}
              <PhotoStrip profileId={p.id} ids={extras.get(p.id) ?? []} size={72} label={(n) => `Photo ${n} of ${p.full_name}`} />
              {/* The call to the family is one of the checks, so the number stands next to them. */}
              {phones.get(p.id) && (
                <p className="flex flex-wrap items-center gap-2">
                  <a href={`tel:${phones.get(p.id)}`} className="btn btn-secondary btn-sm"><Phone size={15} aria-hidden="true" />{phoneLabel(phones.get(p.id)!)}</a>
                  <a href={whatsappLink(phones.get(p.id)!, `Namaste, this is PremSetu about ${p.full_name.split(" ")[0]}'s profile.`)} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm"><MessageCircle size={15} aria-hidden="true" />WhatsApp</a>
                  {p.managed_by !== "self" && <span className="text-sm text-muted">Run by {p.managed_by}</span>}
                </p>
              )}
              <CheckTicks id={p.id} done={checks.get(p.id) ?? new Set()} />
              <p className="text-xs text-muted">Updated {when(p.updated_at)}</p>
            </div>
            <form action={adminStatusAction} className="grid gap-2 content-start">
              <input type="hidden" name="id" value={p.id} />
              {NEEDED_CHECKS.some((k) => !checks.get(p.id)?.has(k))
                ? <ConfirmButton name="status" value="approved" pending="Saving…" className="btn btn-primary" confirm="Checks missing. Tap again"><Check size={17} strokeWidth={2.6} aria-hidden="true" />Approve</ConfirmButton>
                : <SubmitButton name="status" value="approved" pending="Saving…"><Check size={17} strokeWidth={2.6} aria-hidden="true" />Approve</SubmitButton>}
              <details className="rounded-2xl border border-line-strong open:bg-sunken/50 group">
                <summary className="cursor-pointer list-none min-h-11 px-4 flex items-center justify-center gap-1.5 font-bold text-sm [&::-webkit-details-marker]:hidden">
                  Send back to edit<ChevronDown size={16} aria-hidden="true" className="transition-transform group-open:rotate-180" />
                </summary>
                <div className="grid gap-3 px-4 pb-4">
                  <fieldset className="grid gap-1">
                    <legend className="text-sm font-semibold pb-1">What should they change?</legend>
                    {REVIEW_REASONS.map((r) => (
                      <label key={r} className="flex items-start gap-2.5 py-1 text-sm">
                        <input type="checkbox" name="reason" value={r} defaultChecked={p.asked?.reasons.includes(r)} className="size-4.5 mt-0.5 shrink-0 accent-[var(--color-rose)]" />{REASON_ADMIN[r]}
                      </label>
                    ))}
                  </fieldset>
                  <div className="grid gap-1">
                    <label htmlFor={`msg-${p.id}`} className="text-sm font-semibold">Message to the member</label>
                    <textarea id={`msg-${p.id}`} name="message" rows={3} className="input min-h-0" maxLength={300} aria-describedby={`msgh-${p.id}`} />
                    <p id={`msgh-${p.id}`} className="text-xs text-muted">They see this and the boxes above, and get an email.</p>
                  </div>
                  <SubmitButton name="status" value="draft" className="btn btn-secondary" pending="Saving…">Send back</SubmitButton>
                </div>
              </details>
              <SubmitButton name="status" value="hidden" className="btn btn-danger" pending="Saving…">Hide</SubmitButton>
              <div className="grid gap-1 pt-1">
                <label htmlFor={`note-${p.id}`} className="text-sm font-semibold">Note for the log <span className="font-normal text-muted">(only the team sees it)</span></label>
                <input id={`note-${p.id}`} name="note" className="input" maxLength={300} />
              </div>
            </form>
          </article>
        ))}
      </section>
      )}

      {/* Lists with nothing in them share one quiet line, so the page shows only what needs a person. */}
      {clear.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">
          {clear.map((c) => <span key={c} className="inline-flex items-center gap-1.5"><Check size={15} strokeWidth={3} aria-hidden="true" />{c}</span>)}
        </p>
      )}

      {chase.length > 0 && (
        <section className="grid gap-3" aria-labelledby="chase">
          <h2 id="chase" className="text-xl font-semibold">Worth a call</h2>
          <ul className="grid gap-2 md:grid-cols-3">
            {chase.map(([k, one, many]) => (
              <li key={k}><Link href={`/admin/people?list=${k}`} className="card card-hover flex h-full items-center gap-4 p-4 no-underline text-ink"><span className="font-display text-3xl font-semibold text-rose">{n[k]}</span><span>{n[k] === 1 ? one : many}</span></Link></li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <section className="grid gap-3" aria-labelledby="how">
          <h2 id="how" className="text-xl font-semibold">How PremSetu is doing</h2>
          <dl className="card divide-y divide-line">
            {([["Live profiles", `${n.live}`, `${n.brides} ${n.brides === 1 ? "bride" : "brides"}, ${n.grooms} ${n.grooms === 1 ? "groom" : "grooms"}`], ["Members with a plan", `${n.members}`, ""], ["New people, 7 days", `${n.new}`, ""],
              ["Matches, 7 days", `${n.matches7}`, `${n.interests7} interests sent`], ["Paid, 30 days", rupees(n.paid30), ""],
              ["Baba questions today", `${baba.asked}`, baba.asked ? `${baba.people} ${baba.people === 1 ? "person" : "people"}` : ""]] as const).map(([k, x, more]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 px-4 py-2.5"><dt>{k}{more && <span className="text-sm text-muted"> · {more}</span>}</dt><dd className="font-bold">{x}</dd></div>
            ))}
          </dl>
        </section>
        <section className="grid gap-3" aria-labelledby="audit">
          <h2 id="audit" className="text-xl font-semibold">Last things the team did</h2>
          <LogList rows={log} />
          <Link href="/admin/log" className="font-semibold justify-self-start">See the whole log</Link>
        </section>
      </div>
    </div>
  );
}
