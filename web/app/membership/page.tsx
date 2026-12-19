import type { Metadata } from "next";
import { Toran } from "@/components/festive";
import Link from "next/link";
import { BadgeCheck, Check, ChevronDown, ReceiptText, ShieldCheck, X } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { env } from "@/lib/env";
import { rupees } from "@/lib/fields";
import { currentViewer } from "@/lib/session";
import { startCheckoutAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { getLang, getT } from "@/lib/i18n";
import { gatewayEnabled } from "@/lib/payments";
import { getMyProfile, myUpiClaim } from "@/lib/data";
import { upiLink, upiNote } from "@/lib/upi";
import QRCode from "qrcode";
import { UpiForm } from "./upi-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("nav.membership") };
}
export const dynamic = "force-dynamic";


export default async function MembershipPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ status }, v, t, lang] = await Promise.all([searchParams, currentViewer(), getT(), getLang()]);
  const FREE = [t("mem.f1"), t("mem.f2"), t("mem.f3")];
  const MEMBER = [t("mem.m1"), t("mem.m2"), t("mem.m3")];
  const price = rupees(env().MEMBERSHIP_PRICE_PAISE);
  const mock = env().PAYMENT_PROVIDER === "mock";
  const gateway = gatewayEnabled();
  const upiId = env().UPI_ID;
  const showUpi = !!upiId && !!v && !v.isMember;
  const claim = showUpi ? await myUpiClaim(v.id) : null;
  const link = showUpi ? upiLink({ upiId: upiId!, payee: env().UPI_PAYEE, amountPaise: env().MEMBERSHIP_PRICE_PAISE, note: upiNote(v.id) }) : "";
  const qr = showUpi
    ? `data:image/svg+xml;base64,${Buffer.from(await QRCode.toString(link, { type: "svg", margin: 2, errorCorrectionLevel: "M" })).toString("base64")}`
    : "";

  // Members get a confirmation, not a sales page: when it started, what it gives, where to go next.
  if (v?.isMember) {
    const me = v.hasProfile ? await getMyProfile(v.id) : null;
    const since = me?.member_since
      ? new Date(me.member_since).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" })
      : null;
    return (
      <div className="bg-glow">
        <div className="container-narrow max-w-xl py-12 md:py-16 grid gap-6 justify-items-center text-center">
          <span className="grid place-items-center size-20 rounded-full bg-brand text-white shadow-glow motion-safe:animate-rise">
            <BadgeCheck size={40} aria-hidden="true" />
          </span>
          <div className="grid gap-2">
            <p className="eyebrow">{t("mem.eyebrow")}</p>
            <h1 className="text-4xl md:text-5xl font-semibold">{t("mem.youAre")}</h1>
            {since && <p className="text-lg text-muted">{t("me.since", { date: since })}</p>}
          </div>
          <ul className="card p-5 sm:p-6 grid gap-3 w-full text-left">
            {MEMBER.map((x) => (
              <li key={x} className="flex gap-3 items-center">
                <span className="grid place-items-center size-7 shrink-0 rounded-full bg-rose-soft text-rose"><Check size={15} aria-hidden="true" /></span>{x}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/browse" className="btn btn-primary btn-lg">{t("nav.browse")}</Link>
            <Link href="/me#matches-h" className="btn btn-secondary btn-lg">{t("mem.toMatches")}</Link>
          </div>
          <p className="text-sm text-muted"><Link href="/refund">{t("footer.refund")}</Link></p>
        </div>
      </div>
    );
  }

  const upiBody = showUpi && (
    <>
      {claim?.status === "created" ? (
        <p className="notice notice-warn" role="status">{t("mem.upiWaiting", { utr: claim.utr })}</p>
      ) : (
        <>
          {claim?.status === "failed" && (
            <p className="notice notice-bad" role="alert">
              {t("mem.upiRefused", { utr: claim.utr, note: claim.review_note ? `${claim.review_note.replace(/[.\s]*$/, "")}.` : t("mem.upiRefusedDefault") })}
            </p>
          )}
          <div className="grid gap-5 sm:grid-cols-[auto_1fr] items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={t("mem.upiQrAlt", { price, upi: upiId! })} width={200} height={200} className="rounded-2xl border border-line bg-white p-2 shadow-[var(--shadow-card)] justify-self-center" />
            <div className="grid gap-3 content-start">
              <p className="flex gap-3"><span className="grid place-items-center size-7 shrink-0 rounded-full bg-action text-white text-sm font-bold" aria-hidden="true">1</span><span className="min-w-0 [overflow-wrap:anywhere]">{t("mem.upiStep1", { price, upi: upiId! })}</span></p>
              {/* Label above value: a long UPI ID gets the full width instead of breaking into pieces. */}
              <dl className="grid gap-3 rounded-2xl bg-sunken p-4">
                <div className="grid gap-1">
                  <dt className="text-sm text-muted">{t("mem.upiId")}</dt>
                  <dd className="flex flex-wrap items-center gap-x-3 gap-y-2"><span className="min-w-0 font-bold select-all [overflow-wrap:anywhere]">{upiId!.split("@")[0]}<wbr />{upiId!.includes("@") ? "@" + upiId!.split("@").slice(1).join("@") : ""}</span><span className="shrink-0"><CopyButton text={upiId!} label={t("common.copy")} done={t("common.copied")} /></span></dd>
                </div>
                <div className="grid gap-1">
                  <dt className="text-sm text-muted">{t("mem.upiPayee")}</dt>
                  <dd className="font-semibold">{env().UPI_PAYEE}</dd>
                </div>
              </dl>
              <a href={link} className="btn btn-primary btn-lg w-full sm:hidden">{t("mem.upiApp")}</a>
            </div>
          </div>
          <div className="grid gap-2">
            <p className="flex gap-3"><span className="grid place-items-center size-7 shrink-0 rounded-full bg-action text-white text-sm font-bold" aria-hidden="true">2</span><span>{t("mem.upiStep2")}</span></p>
            <UpiForm lang={lang} />
          </div>
        </>
      )}
      <p className="hint">{t("mem.upiNote")}</p>
    </>
  );

  return (
    <div className="bg-glow">
    <Toran id="mem-toran" className="opacity-80" />
    <div className="container-page pt-6 pb-10 md:pt-8 md:pb-14 grid gap-10">
      <div className="grid gap-4 max-w-2xl mx-auto text-center justify-items-center">
        <p className="eyebrow">{t("mem.eyebrow")}</p>
        <h1 className="text-4xl md:text-5xl font-semibold">{t("mem.title", { price })}</h1>
        <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-semibold">
          <li className="flex items-center gap-1.5"><ShieldCheck size={16} className="text-rose" aria-hidden="true" />{t("mem.trust2")}</li>
          <li><a href="#how-pay" className="flex items-center gap-1.5 text-ink underline decoration-line underline-offset-4 hover:decoration-rose"><ReceiptText size={16} className="text-rose" aria-hidden="true" />{t("mem.trust3")}</a></li>
        </ul>
      </div>

      {status === "failed" && <p className="notice notice-bad" role="alert">{t("mem.failed")}</p>}
      {status === "pending" && <p className="notice notice-warn" role="status">{t("mem.pending")}</p>}

      <div className="grid gap-6 md:grid-cols-2 items-stretch max-w-4xl w-full mx-auto">
        {/* People with a profile are already on Free: on phones skip straight to the member card and payment. */}
        <section className={`card p-7 gap-5 content-start ${v?.hasProfile ? "hidden md:grid" : "grid"}`} aria-labelledby="free">
          <div className="grid gap-1">
            <h2 id="free" className="text-2xl font-semibold">{t("mem.free")}</h2>
            <p className="font-display text-4xl font-semibold">₹0</p>
          </div>
          <ul className="grid gap-3">
            {FREE.map((t) => <li key={t} className="flex gap-3 items-center"><span className="grid place-items-center size-6 shrink-0 rounded-full bg-sunken text-muted" aria-hidden="true"><Check size={14} strokeWidth={3} /></span>{t}</li>)}
          </ul>
        </section>
        {/* Phones: the paid plan (and its pay button) comes first; side by side from tablet up. */}
        <div className="rounded-[22px] border-2 border-rose shadow-[var(--shadow-lift)] order-first md:order-none">
        <section className="h-full rounded-[20px] bg-surface p-7 grid gap-5 content-start" aria-labelledby="member">
          <div className="grid gap-1">
            <h2 id="member" className="text-2xl font-semibold flex items-center gap-2">{t("mem.member")}<BadgeCheck size={22} className="text-rose" aria-hidden="true" /></h2>
            <p><span className="font-display text-4xl font-semibold">{price}</span> <span className="text-muted font-semibold">{t("home.once")}</span></p>
          </div>
          <ul className="grid gap-3">
            {MEMBER.map((t) => <li key={t} className="flex gap-3 items-center font-medium"><span className="grid place-items-center size-6 shrink-0 rounded-full bg-rose-soft text-rose" aria-hidden="true"><Check size={14} strokeWidth={3} /></span>{t}</li>)}
          </ul>
          {v?.isMember ? (
            <p className="notice notice-ok">{t("mem.youAre")} <Link href="/browse">{t("nav.browse")}</Link></p>
          ) : v && gateway ? (
            <form action={startCheckoutAction} className="grid gap-2">
              <SubmitButton className="btn btn-primary btn-lg btn-wrap w-full" pending={t("mem.opening")}>{t("mem.pay", { price })}</SubmitButton>
              <p className="hint">
                {mock
                  ? t("mem.test")
                  : `${t("mem.cashfree")} ${t("mem.instant")}`}
              </p>
            </form>
          ) : v ? (
            <a href="#upi" className="btn btn-primary btn-lg btn-wrap w-full">{t("mem.upiTitle")}</a>
          ) : (
            <div className="grid gap-2">
              <Link href="/register" className="btn btn-primary btn-lg btn-wrap w-full">{t("mem.createFirst")}</Link>
              <p className="hint">{t("mem.haveOne")} <Link href="/login?next=/membership">{t("nav.login")}</Link></p>
            </div>
          )}
        </section>
        </div>
      </div>

      {showUpi && (gateway && !claim ? (
        // With a card or UPI checkout above, paying by hand is the rare path: folded, so the page is one card and one button.
        // Same shape as the "how paying works" fold below it, so the two read as a pair.
        <details id="upi" className="max-w-2xl w-full mx-auto scroll-mt-2 group rounded-2xl border border-line bg-surface">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            <span id="upi-title">{t("mem.upiOr")}</span>
            <ChevronDown size={18} className="text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="grid gap-6 px-5 pb-5">
            {upiBody}
          </div>
        </details>
      ) : (
        <section id="upi" className="card p-6 md:p-8 grid gap-6 max-w-4xl w-full mx-auto scroll-mt-2" aria-labelledby="upi-title">
          <h2 id="upi-title" className="text-2xl font-semibold">{gateway ? t("mem.upiOr") : t("mem.upiTitle")}</h2>
          {upiBody}
        </section>
      ))}

      <details id="how-pay" className="max-w-2xl w-full mx-auto scroll-mt-28 group rounded-2xl border border-line bg-surface text-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 font-semibold [&::-webkit-details-marker]:hidden">
          {t("mem.aboutTitle")}
          <ChevronDown size={18} className="text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="grid gap-4 px-5 pb-4 text-muted">
          <div className="grid gap-4 sm:grid-cols-2">
            {([["mem.refYes", ["mem.refYes1", "mem.refYes2", "mem.refYes3", "mem.refYes4"], true], ["mem.refNo", ["mem.refNo1", "mem.refNo2", "mem.refNo3"], false]] as const).map(([head, items, yes]) => (
              <div key={head} className="grid gap-2 content-start">
                <p className="font-semibold text-ink">{t(head)}</p>
                <ul className="grid gap-1.5">
                  {items.map((k) => (
                    <li key={k} className="flex gap-2 items-start">
                      <span className={`grid place-items-center size-5 shrink-0 rounded-full mt-px ${yes ? "bg-ok text-white" : "bg-sunken text-muted"}`} aria-hidden="true">
                        {yes ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}
                      </span>
                      <span className="text-ink">{t(k)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p>{t("mem.about1")}</p>
          <p>{t("mem.about2a")} <Link href="/refund">{t("mem.about2b")}</Link> {t("mem.about2c")}</p>
        </div>
      </details>
    </div>
    </div>
  );
}
