import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, ExternalLink, Mail, MessageCircle, Phone } from "lucide-react";
import { z } from "zod";
import { adminNoteAction, adminRecordPaymentAction, adminRefundAction, adminRemoveNoteAction, adminStatusAction } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { ConfirmButton } from "@/components/confirm-button";
import { PhotoStrip } from "@/components/photo-strip";
import { SubmitButton } from "@/components/submit-button";
import { CheckTicks, LogList, TeamHead } from "@/components/team";
import { extraPhotos } from "@/lib/data";
import { phoneLabel, rupees, whatsappLink } from "@/lib/fields";
import { emailOf } from "@/lib/notify";
import { isLowerPlan, pricePaise, PRODUCTS, type PlanId } from "@/lib/plans";
import { refText } from "@/lib/ref";
import { REASON_ADMIN } from "@/lib/review";
import { requireAdmin } from "@/lib/session";
import { adminLog, adminPerson } from "@/lib/team";
import { CHECK_NAME, NEEDED_CHECKS, PRODUCT_NAME, PROVIDER_NAME, STATUS, teamDay, teamWhen } from "@/lib/team-words";

export const metadata: Metadata = { title: "Person · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

const H2 = "font-sans tracking-normal text-lg font-bold";

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const [v, { id }] = await Promise.all([requireAdmin(), params]);
  if (!z.uuid().safeParse(id).success) notFound();
  const p = await adminPerson(v.id, id);
  if (!p) notFound();
  // The address is for the team's own use (writing to a family); on the demo it is shown for sample people only.
  const [log, photos, email] = await Promise.all([adminLog(v.id, { person: id, size: 20 }), extraPhotos(v.id, id), p.contact_hidden ? null : emailOf(id).catch(() => null)]);
  const first = p.full_name.split(" ")[0]!;
  const missing = NEEDED_CHECKS.filter((k) => !p.done[k]);
  const sell = PRODUCTS.filter((x) => (x === "registration" ? !p.registered_at : !isLowerPlan(p.plan as PlanId | null, p.member, x)));
  const facts: [string, React.ReactNode][] = [
    ["Phone", p.phone ? phoneLabel(p.phone) : p.contact_hidden ? "Hidden on the demo site" : "None saved"],
    ["Email", email ?? (p.contact_hidden ? "Hidden on the demo site" : "None")],
    ["Run by", p.managed_by === "self" ? "Themselves" : p.managed_by[0]!.toUpperCase() + p.managed_by.slice(1)],
    ["Joined", teamDay(p.created_at)],
    ["Last active", p.active_days === null ? "Over two weeks ago" : p.active_days === 0 ? "Today" : p.active_days === 1 ? "Yesterday" : `${p.active_days} days ago`],
    ["Registration", p.registered_at ? `Paid ${teamDay(p.registered_at)}` : "Not paid"],
    ["Plan", p.member ? `${p.plan ? PRODUCT_NAME[p.plan] : "Member"}${p.plan_until ? ` until ${teamDay(p.plan_until)}` : ", no end date"}` : p.plan_until ? `${PRODUCT_NAME[p.plan!]} ended ${teamDay(p.plan_until)}` : "None"],
    ["Interest", `${p.sent} sent, ${p.received} received, ${p.matches} ${p.matches === 1 ? "match" : "matches"}`],
    ...(p.blocked_by > 0 ? [["Blocked by", `${p.blocked_by} ${p.blocked_by === 1 ? "person" : "people"}`] as [string, string]] : []),
  ];

  return (
    <div className="container-page py-8 grid gap-6">
      <TeamHead at="people" title={`${p.full_name}, ${p.age}`}>
        <p className="flex flex-wrap items-center gap-2 text-muted">
          <span className={`badge ${STATUS[p.status]![1]}`}>{STATUS[p.status]![0]}</span>
          {[refText(p.ref), p.gender === "male" ? "Groom" : "Bride", p.city, p.state].filter(Boolean).join(" · ")}
        </p>
      </TeamHead>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
        <div className="grid gap-6">
          <section className="card p-5 grid gap-4" aria-label="Contact and account">
            <div className="flex items-start gap-4">
              <Avatar id={p.id} name={p.full_name} showPhoto={p.has_photo} size={96} rounded="card" version={p.updated_at} />
              <div className="flex flex-wrap gap-2">
                {p.phone && <a href={`tel:${p.phone}`} className="btn btn-primary btn-sm"><Phone size={16} aria-hidden="true" />Call</a>}
                {p.phone && <a href={whatsappLink(p.phone, `Namaste ${first}, this is the PremSetu team.`)} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm"><MessageCircle size={16} aria-hidden="true" />WhatsApp</a>}
                {email && <a href={`mailto:${email}`} className="btn btn-secondary btn-sm"><Mail size={16} aria-hidden="true" />Email</a>}
                <Link href={`/p/${p.id}`} className="btn btn-secondary btn-sm"><ExternalLink size={16} aria-hidden="true" />Profile page</Link>
              </div>
            </div>
            <PhotoStrip profileId={p.id} ids={photos} size={64} label={(n) => `Photo ${n} of ${p.full_name}`} />
            <dl className="grid text-sm">
              {facts.map(([k, x]) => <div key={k} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 border-t border-line py-2 first:border-0"><dt className="text-muted">{k}</dt><dd className="font-semibold break-words">{x}</dd></div>)}
            </dl>
            <form action={adminStatusAction} className="flex flex-wrap gap-2 border-t border-line pt-4">
              <input type="hidden" name="id" value={p.id} />
              {p.status !== "approved" && (missing.length
                ? <ConfirmButton name="status" value="approved" className="btn btn-primary" confirm="Checks missing. Tap again">Make live</ConfirmButton>
                : <SubmitButton name="status" value="approved" pending="Saving…">Make live</SubmitButton>)}
              {p.status !== "hidden" && <ConfirmButton name="status" value="hidden" className="btn btn-secondary text-bad" confirm="Tap again to hide">Hide profile</ConfirmButton>}
            </form>
          </section>

          {p.asked && (
            <section className="notice notice-warn text-sm" aria-label="Sent back">
              <span className="font-bold">Sent back {teamWhen(p.asked.at)}.</span> We asked for: {[...p.asked.reasons.map((r) => REASON_ADMIN[r]), p.asked.message].filter(Boolean).join(" · ") || "another look"}
            </section>
          )}
        </div>

        <div className="grid gap-8">
          <section className="grid gap-3" aria-labelledby="checks-h">
            <h2 id="checks-h" className={H2}>Checks</h2>
            {missing.length > 0 && <p className="text-sm text-muted">Still to do: {missing.map((k) => CHECK_NAME[k]).join(", ")}. Look at documents, never copy them.</p>}
            <CheckTicks id={p.id} done={p.done} />
          </section>

          <section className="grid gap-3" aria-labelledby="notes-h">
            <h2 id="notes-h" className={H2}>Team notes</h2>
            <form action={adminNoteAction} className="flex gap-2">
              <input type="hidden" name="id" value={p.id} />
              <label htmlFor="note" className="sr-only">New note</label>
              <input key={p.notes.length} id="note" name="note" className="input grow" maxLength={500} required placeholder="Call after 6, speak to the mother" />
              <SubmitButton className="btn btn-secondary" pending="…">Add</SubmitButton>
            </form>
            {p.notes.length > 0 && (
              <ul className="grid gap-2">
                {p.notes.map((n) => (
                  <li key={n.id} className="flex items-start justify-between gap-3 rounded-[14px] bg-marigold-soft/70 px-4 py-3">
                    <p className="min-w-0"><span className="whitespace-pre-line break-words">{n.body}</span><span className="block text-sm text-muted">{[n.by, teamWhen(n.at)].filter(Boolean).join(" · ")}</span></p>
                    <form action={adminRemoveNoteAction}>
                      <input type="hidden" name="note" value={n.id} /><input type="hidden" name="id" value={p.id} />
                      <ConfirmButton className="btn btn-quiet btn-sm" confirm="Tap again">Remove</ConfirmButton>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="grid gap-3" aria-labelledby="pay-h">
            <h2 id="pay-h" className={H2}>Payments</h2>
            {p.payments.length > 0 && (
              <ul className="card divide-y divide-line">
                {p.payments.map((y) => (
                  <li key={y.order} className="p-4 grid gap-2 text-sm">
                    <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <span className="font-semibold">{PRODUCT_NAME[y.product] ?? y.product} · {rupees(y.amount)}
                        {y.refunded ? <span className="badge badge-warn ml-2">Refunded</span> : y.status === "paid" ? <span className="badge badge-ok ml-2">Paid</span> : <span className="badge badge-muted ml-2">{y.status === "failed" ? "Did not go through" : y.provider === "upi" ? "To check" : "Not paid"}</span>}</span>
                      <span className="text-muted">{teamWhen(y.paid ?? y.created)} · {PROVIDER_NAME[y.provider] ?? y.provider}</span>
                    </p>
                    {(y.utr || y.note || y.refund_note) && <p className="text-muted">{[y.utr && `UTR ${y.utr}`, y.note, y.refunded && `sent back ${teamDay(y.refunded)}${y.refund_note ? `: ${y.refund_note}` : ""}`].filter(Boolean).join(" · ")}</p>}
                    {y.status === "paid" && !y.refunded && (
                      <details className="group">
                        <summary className="cursor-pointer list-none inline-flex min-h-9 items-center gap-1 font-semibold text-rose-ink [&::-webkit-details-marker]:hidden">Record a refund<ChevronDown size={15} aria-hidden="true" className="transition-transform group-open:rotate-180" /></summary>
                        <form action={adminRefundAction} className="grid gap-2 pt-1">
                          <input type="hidden" name="order" value={y.order} /><input type="hidden" name="id" value={p.id} />
                          <p className="text-muted">Send the money back first, from your bank or the payment gateway. This writes it down and takes back what the payment bought{y.product === "registration" ? "" : ": the plan loses these months"}.</p>
                          <div className="flex flex-wrap gap-2">
                            <label htmlFor={`rf-${y.order}`} className="sr-only">Refund note</label>
                            <input id={`rf-${y.order}`} name="note" className="input grow w-48" maxLength={300} placeholder="Why, and the bank reference" />
                            <ConfirmButton className="btn btn-secondary" confirm="Tap again to record">Money sent back</ConfirmButton>
                          </div>
                        </form>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {sell.length > 0 && (
              <details className="card p-4 group">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-2 font-semibold [&::-webkit-details-marker]:hidden">Record cash or a bank transfer<ChevronDown size={17} aria-hidden="true" className="transition-transform group-open:rotate-180" /></summary>
                <form action={adminRecordPaymentAction} className="grid gap-3 pt-3">
                  <input type="hidden" name="id" value={p.id} />
                  <fieldset className="flex flex-wrap gap-2">
                    <legend className="label mb-1.5">What did they pay for?</legend>
                    {sell.map((x, i) => <label key={x} className="chip chip-sm"><input type="radio" name="product" value={x} defaultChecked={i === 0} />{PRODUCT_NAME[x]} {rupees(pricePaise(x))}</label>)}
                  </fieldset>
                  <div className="field"><label htmlFor="pay-note">Receipt number or bank reference</label><input id="pay-note" name="note" className="input" maxLength={300} /></div>
                  <p className="text-sm text-muted">Record it only when the money is in hand. It switches on at once and {first} gets an email.</p>
                  <ConfirmButton className="btn btn-primary justify-self-start" confirm="Tap again: money received">Record payment</ConfirmButton>
                </form>
              </details>
            )}
          </section>

          {(p.reports.length > 0 || p.reported_others > 0) && (
            <section className="grid gap-3" aria-labelledby="rep-h">
              <h2 id="rep-h" className={H2}>Reports</h2>
              {p.reports.length > 0 && (
                <ul className="card divide-y divide-line text-sm">
                  {p.reports.map((r) => (
                    <li key={r.id} className="p-4 grid gap-1">
                      <p>{r.reason}</p>
                      <p className="text-muted">From <Link href={`/admin/people/${r.by_id}`}>{r.by}</Link> · {teamWhen(r.at)} · {r.closed ? `closed ${teamDay(r.closed)}` : <Link href="/admin#reports" className="font-semibold">open, answer it on Today</Link>}</p>
                    </li>
                  ))}
                </ul>
              )}
              {p.reported_others > 0 && <p className="text-sm text-muted">{first} has reported {p.reported_others} {p.reported_others === 1 ? "person" : "people"}.</p>}
            </section>
          )}

          <section className="grid gap-3" aria-labelledby="hist-h">
            <h2 id="hist-h" className={H2}>What happened</h2>
            <LogList rows={log} person />
          </section>
        </div>
      </div>
    </div>
  );
}
