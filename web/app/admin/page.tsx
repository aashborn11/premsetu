import type { Metadata } from "next";
import { refText } from "@/lib/ref";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { REASON_ADMIN, REVIEW_REASONS } from "@/lib/review";
import { adminBabaToday, adminCallbacks, adminOverview, adminQueue, adminSathiFamilies, adminSearch, adminUpiQueue, extraPhotos } from "@/lib/data";
import { PhotoStrip } from "@/components/photo-strip";
import { mfaState } from "@/lib/auth";
import { DIETS, heightLabel, label, MARITAL, phoneLabel, rupees } from "@/lib/fields";
import { requireAdmin } from "@/lib/session";
import { adminCallbackAction, adminReportAction, adminStatusAction, adminUpiAction } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { SubmitButton } from "@/components/submit-button";
import { translator, type Key } from "@/lib/i18n-dict";

const tEn = translator("en");

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

const when = (s: string) => new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

const STATUS: Record<string, [string, string]> = {
  draft: ["Draft", "badge-muted"], pending_review: ["To review", "badge-warn"], approved: ["Live", "badge-ok"], hidden: ["Hidden", "badge-muted"],
};

/** What a payment was for, as the team reads it. */
const PRODUCT_NAME: Record<string, string> = { registration: "Registration", silver: "Silver", gold: "Gold", setu_sathi: "Setu Sathi", member: "Membership (old)" };

/** Plain names for the parts of a profile, for "Changed:" in the review queue. */
const CHANGE_LABEL: Record<string, string> = {
  full_name: "Name", about: "About", prompts: "Answers", photo_path: "Photo", religion: "Religion", community: "Community",
  mother_tongue: "Mother tongue", city: "City", state: "State", education: "Education", profession: "Work",
  annual_income_lakh: "Income", height_cm: "Height", marital_status: "Marital status", diet: "Diet", family_type: "Family type",
  smokes: "Smoking", drinks: "Drinking", moves: "Moving city",
  manglik: "Manglik", managed_by: "Created by", father_work: "Father's work", mother_work: "Mother's work",
  brothers: "Brothers", sisters: "Sisters", date_of_birth: "Date of birth", gender: "Gender", seeking: "Looking for",
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [v, { q = "" }] = await Promise.all([requireAdmin(), searchParams]);
  const [queue, o, mfa, hits, upi, sathi, baba, calls] = await Promise.all([adminQueue(v.id), adminOverview(v.id), mfaState(), adminSearch(v.id, q), adminUpiQueue(v.id), adminSathiFamilies(v.id), adminBabaToday(), adminCallbacks(v.id)]);
  const extras = new Map(await Promise.all(queue.map(async (p) => [p.id, await extraPhotos(v.id, p.id)] as const)));

  const clear = [
    o.reports.length === 0 && "No open reports", upi.length === 0 && "No UPI payments to check",
    calls.length === 0 && "No one waiting for a call", queue.length === 0 && "No profiles to review",
  ].filter((x) => x !== false);

  return (
    <div className="container-page py-10 grid gap-8">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold">Admin</h1>
        {mfa.mode === "local" && (
          <p className="notice notice-warn">Local mode: two-step sign-in is switched off here. On Supabase every admin needs it.</p>
        )}
        <p className="text-muted">Every action on this page is written to the audit log with your name.</p>
      </div>

      {/* Counts; the ones that need doing jump to their list and light up when not zero. */}
      <dl className="grid gap-2 sm:gap-3 grid-cols-3 md:grid-cols-5">
        {([["To review", o.counts.pending, "#queue"], ["UPI to check", o.counts.upi, "#upi"], ["Open reports", o.counts.reports, "#reports"], ["Call backs", calls.length, "#callbacks"],
          ["Live profiles", o.counts.approved, null], ["All profiles", o.counts.profiles, null], ["Members now", o.counts.members, null], ["Paid, last 30 days", rupees(o.counts.paid30), null], [`Baba questions today (${baba.people} ${baba.people === 1 ? "person" : "people"})`, baba.asked, null]] as const).map(([k, n, href]) => {
          const hot = !!href && Number(n) > 0;
          const to = hot ? href : null; // an empty list is not on the page, so its count is not a link
          return (
            <div key={k} className={`card relative p-3 sm:p-4 grid content-start gap-0.5 ${hot ? "!border-rose bg-rose-soft" : ""} ${to ? "card-hover" : ""}`}>
              <dt className="text-xs sm:text-sm text-muted leading-snug order-last">{k}</dt>
              <dd className={`font-display text-2xl sm:text-3xl font-semibold ${hot ? "text-rose" : ""}`}>
                {to ? <a href={to} className="no-underline text-inherit after:absolute after:inset-0" aria-label={`${k}: ${n}`}>{n}</a> : n}
              </dd>
            </div>
          );
        })}
      </dl>

      {/* What needs a person comes first: safety, then money, then calls, then new profiles. */}
      {o.reports.length > 0 && (
      <section className="grid gap-3" aria-labelledby="reports">
        <h2 id="reports" className="text-xl font-semibold scroll-mt-2">Open reports</h2>
          <ul className="card divide-y divide-line">
            {o.reports.map((r) => (
              <li key={r.id} className="p-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-start">
                <div className="grid gap-1">
                  <p>
                    <Link href={`/p/${r.reported_id}`} className="font-semibold">{r.name}</Link>{" "}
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
                    {y.user_id ? <Link href={`/p/${y.user_id}`} className="font-semibold">{y.name}</Link> : <span className="text-muted">Deleted account</span>}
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
                  <p><Link href={`/p/${c.user_id}`} className="font-semibold">{c.name}</Link> <span className="text-sm text-muted">{refText(c.ref)}{c.managed_by !== "self" ? ` · run by ${c.managed_by}` : ""}</span></p>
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
                <Link href={`/p/${p.id}`}>{p.full_name}</Link>, {p.age} · {p.gender === "male" ? "Man" : "Woman"}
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
              <p className="text-xs text-muted">Updated {when(p.updated_at)}</p>
            </div>
            <form action={adminStatusAction} className="grid gap-2 content-start">
              <input type="hidden" name="id" value={p.id} />
              <SubmitButton name="status" value="approved" pending="Saving…"><Check size={17} strokeWidth={2.6} aria-hidden="true" />Approve</SubmitButton>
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

      <section className="grid gap-3" aria-labelledby="find">
        <h2 id="find" className="text-xl font-semibold">Find a profile</h2>
        <form role="search" className="flex flex-wrap gap-2 items-end" action="/admin">
          <div className="field grow max-w-md">
            <label htmlFor="q">Name, city, phone or PremSetu ID (PS10234)</label>
            <input id="q" name="q" type="search" className="input" defaultValue={q} maxLength={60} />
          </div>
          <button className="btn btn-secondary" type="submit">Search</button>
          {q && <Link href="/admin" className="btn btn-quiet">Clear</Link>}
        </form>
        {q.trim().length >= 2 && (
          hits.length === 0 ? <p className="text-muted">Nobody matches “{q}”.</p> : (
            <ul className="card divide-y divide-line" aria-label="Search results">
              {hits.map((h) => (
                <li key={h.id} className="p-4 flex flex-wrap gap-3 items-center justify-between">
                  <div className="grid gap-1">
                    <p>
                      <Link href={`/p/${h.id}`} className="font-semibold">{h.full_name}</Link>, {h.age} · {h.gender === "male" ? "Man" : "Woman"}
                      {" "}<span className={`badge ${STATUS[h.status]![1]} ml-1`}>{STATUS[h.status]![0]}</span>
                      {h.is_member && <span className="badge badge-ok ml-1">Member</span>}
                      {h.reports > 0 && <span className="badge badge-warn ml-1">{h.reports} open {h.reports === 1 ? "report" : "reports"}</span>}
                    </p>
                    <p className="text-sm text-muted">{[refText(h.ref), h.city, h.state, phoneLabel(h.phone)].filter(Boolean).join(" · ")}</p>
                  </div>
                  <form action={adminStatusAction} className="flex gap-2">
                    <input type="hidden" name="id" value={h.id} />
                    {h.status !== "approved" && <SubmitButton name="status" value="approved" className="btn btn-secondary" pending="…">Make live</SubmitButton>}
                    {h.status !== "hidden" && <SubmitButton name="status" value="hidden" className="btn btn-danger" pending="…">Hide</SubmitButton>}
                  </form>
                </li>
              ))}
            </ul>
          )
        )}
      </section>

      {sathi.length > 0 && (
      <section className="grid gap-3" aria-labelledby="sathi">
        <h2 id="sathi" className="text-xl font-semibold scroll-mt-2">Setu Sathi families ({sathi.length})</h2>
          <ul className="card divide-y divide-line">
            {sathi.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4">
                <Link href={`/p/${f.id}`} className="font-semibold">{f.full_name}</Link>
                <span className="text-sm text-muted">{[refText(f.ref), f.city, f.managed_by !== "self" ? `run by ${f.managed_by}` : null, `${f.matches} match${f.matches === 1 ? "" : "es"}`, `until ${new Date(f.until).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}`].filter(Boolean).join(" · ")}</span>
                {f.phone && <a href={`tel:${f.phone}`} className="btn btn-secondary btn-sm ml-auto">Call {phoneLabel(f.phone)}</a>}
              </li>
            ))}
          </ul>
      </section>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="grid gap-3" aria-labelledby="payments">
          <h2 id="payments" className="text-xl font-semibold">Recent payments</h2>
          <div className="card overflow-x-auto" tabIndex={0} role="region" aria-label="Recent payments, scrolls sideways on a phone">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted border-b border-line"><th className="p-3">When</th><th className="p-3">Who</th><th className="p-3">Amount</th><th className="p-3">For</th><th className="p-3">Status</th></tr></thead>
              <tbody>
                {o.payments.map((y) => (
                  <tr key={y.provider_order_id} className="border-b border-line last:border-0">
                    <td className="p-3 whitespace-nowrap">{when(y.created_at)}</td>
                    <td className="p-3">{y.name ?? <span className="text-muted">Deleted account</span>}</td>
                    <td className="p-3">{rupees(y.amount_paise)}</td>
                    <td className="p-3">{PRODUCT_NAME[y.product] ?? y.product}</td>
                    <td className="p-3"><span className={`badge ${y.status === "paid" ? "badge-ok" : y.status === "failed" ? "badge-muted" : "badge-warn"}`}>{y.status}</span></td>
                  </tr>
                ))}
                {o.payments.length === 0 && <tr><td colSpan={5} className="p-3 text-muted">No payments yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid gap-3" aria-labelledby="audit">
          <h2 id="audit" className="text-xl font-semibold">Audit log</h2>
          <ul className="card divide-y divide-line text-sm max-h-[28rem] overflow-y-auto" tabIndex={0} aria-label="Audit log entries">
            {o.audit.map((a, i) => (
              <li key={i} className="p-3 flex gap-3 justify-between">
                <span><span className="font-semibold">{a.action}</span> {a.detail && Object.keys(a.detail).length ? <span className="text-muted">{Object.entries(a.detail).filter(([, x]) => x !== null && x !== "").map(([k, x]) => `${k.replace(/_/g, " ")}: ${typeof x === "object" ? JSON.stringify(x) : String(x)}`).join(" · ")}</span> : null}</span>
                <span className="text-muted whitespace-nowrap">{when(a.at)}</span>
              </li>
            ))}
            {o.audit.length === 0 && <li className="p-3 text-muted">No admin actions yet.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
