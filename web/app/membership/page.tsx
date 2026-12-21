import type { Metadata } from "next";
import { Toran } from "@/components/festive";
import Link from "next/link";
import { BadgeCheck, Check, ChevronDown, Crown, Gem, HandHeart, ReceiptText, ShieldCheck, Sparkles, X } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { env } from "@/lib/env";
import { rupees } from "@/lib/fields";
import { currentViewer } from "@/lib/session";
import { startCheckoutAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { getLang, getT } from "@/lib/i18n";
import { gatewayEnabled } from "@/lib/payments";
import { myUpiClaim } from "@/lib/data";
import { upiLink, upiNote } from "@/lib/upi";
import { babaReady } from "@/lib/astro/baba";
import { PLANS, PLAN_IDS, isLowerPlan, isProduct, pricePaise, type PlanId, type Product } from "@/lib/plans";
import { pick as pickStrings, type Key, type T } from "@/lib/i18n-dict";
import { UPI_KEYS } from "@/lib/i18n-keys";
import QRCode from "qrcode";
import { UpiForm } from "./upi-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("nav.membership") };
}
export const dynamic = "force-dynamic";

const FEATURES: Record<PlanId, Key[]> = {
  silver: ["pl.s1", "pl.s2", "pl.s6", "pl.s3", "pl.s4", "pl.s5"],
  gold: ["pl.g0", "pl.g1", "pl.g2", "pl.g3"],
  setu_sathi: ["pl.t0", "pl.t1", "pl.t2"],
};
const ICON = { silver: Gem, gold: Crown, setu_sathi: HandHeart } as const;
// Silver, gold and a warm maroon: each card has its own colour so the three read apart at a glance.
const TONE: Record<PlanId, { ring: string; chip: string; head: string }> = {
  silver: { ring: "border-line-strong", chip: "bg-surface text-ink", head: "bg-gradient-to-br from-[#eef0f3] to-[#dfe3e8] dark:from-[#2c2a2a] dark:to-[#222]" },
  gold: { ring: "border-saffron", chip: "bg-surface text-saffron-ink", head: "bg-gradient-to-br from-[#fcefd6] to-[#f3d79f] dark:from-[#3a2c17] dark:to-[#2b2112]" },
  setu_sathi: { ring: "border-rose", chip: "bg-surface text-rose-ink", head: "bg-gradient-to-br from-[#f9e6e3] to-[#efc6c4] dark:from-[#3a1f22] dark:to-[#2a1719]" },
};

function Tick({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5 items-start">
      <span className="grid place-items-center size-5 mt-0.5 shrink-0 rounded-full bg-ok text-white" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>
      <span>{children}</span>
    </li>
  );
}

function PayButton({ product, label, primary, gateway, signedIn }: { product: Product; label: string; primary: boolean; gateway: boolean; signedIn: boolean }) {
  const cls = `btn ${primary ? "btn-primary" : "btn-secondary"} btn-lg btn-wrap w-full`;
  if (!signedIn) return <Link href="/register" className={cls}>{label}</Link>;
  if (!gateway) return <Link href={`/membership?pick=${product}#upi`} className={cls}>{label}</Link>;
  return (
    <form action={startCheckoutAction}>
      <input type="hidden" name="product" value={product} />
      <SubmitButton className={cls}>{label}</SubmitButton>
    </form>
  );
}

function when(iso: string, lang: string) {
  return new Date(iso).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}

export default async function MembershipPage({ searchParams }: { searchParams: Promise<{ status?: string; pick?: string }> }) {
  const [{ status, pick: rawPick }, v, t, lang] = await Promise.all([searchParams, currentViewer(), getT(), getLang()]);
  const mock = env().PAYMENT_PROVIDER === "mock";
  // Until Jyotish Baba is switched on, its plan lines say so, so nobody pays expecting it today.
  const BABA_LINES = new Set<Key>(["pl.reg4", "pl.s5", "pl.g3", "pl.t2"]);
  const soon = !babaReady();
  const line = (k: Key) => (soon && BABA_LINES.has(k) ? `${t(k)} ${t("pl.soon")}` : t(k));
  const gateway = gatewayEnabled();
  const registered = !!v?.isRegistered;
  const signedIn = !!v?.hasProfile;
  // What the UPI section is for: the plan they tapped, else registration first, else Gold.
  const pick: Product = isProduct(rawPick) && !(rawPick === "registration" && registered) ? rawPick : registered ? "gold" : "registration";
  const upiId = env().UPI_ID;
  const showUpi = !!upiId && signedIn;
  const claim = showUpi ? await myUpiClaim(v!.id) : null;
  const price = (p: Product) => rupees(pricePaise(p));
  const link = showUpi ? upiLink({ upiId: upiId!, payee: env().UPI_PAYEE, amountPaise: pricePaise(pick), note: upiNote(v!.id) }) : "";
  const qr = showUpi
    ? `data:image/svg+xml;base64,${Buffer.from(await QRCode.toString(link, { type: "svg", margin: 2, errorCorrectionLevel: "M" })).toString("base64")}`
    : "";
  const planName = (p: PlanId) => t(`pl.${p}` as Key);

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
          {/* Which payment this is: a tap switches the amount and the code. */}
          <nav aria-label={t("pl.payFor")} className="flex flex-wrap gap-2">
            {(registered ? PLAN_IDS : (["registration", ...PLAN_IDS] as Product[])).map((p) => (
              <Link key={p} href={`/membership?pick=${p}#upi`} scroll={false} aria-current={p === pick ? "true" : undefined}
                className={`chip no-underline ${p === pick ? "!border-rose bg-rose-soft text-rose-ink" : "text-ink"}`}>
                {p === "registration" ? t("pl.regTitle") : planName(p)} · {price(p)}
              </Link>
            ))}
          </nav>
          <div className="grid gap-5 sm:grid-cols-[auto_1fr] items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={t("mem.upiQrAlt", { price: price(pick), upi: upiId! })} width={200} height={200} className="rounded-2xl border border-line bg-white p-2 shadow-[var(--shadow-card)] justify-self-center" />
            <div className="grid gap-3 content-start">
              <p className="flex gap-3"><span className="grid place-items-center size-7 shrink-0 rounded-full bg-action text-white text-sm font-bold" aria-hidden="true">1</span><span className="min-w-0 [overflow-wrap:anywhere]">{t("mem.upiStep1", { price: price(pick), upi: upiId! })}</span></p>
              <dl className="grid gap-3 rounded-2xl bg-sunken p-4">
                <div className="grid gap-1">
                  <dt className="text-sm text-muted">{t("mem.upiId")}</dt>
                  <dd className="flex flex-wrap items-center gap-x-3 gap-y-2"><span className="min-w-0 font-bold select-all [overflow-wrap:anywhere]">{upiId}</span><span className="shrink-0"><CopyButton text={upiId!} label={t("common.copy")} done={t("common.copied")} /></span></dd>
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
            <UpiForm strings={pickStrings(lang, UPI_KEYS)} product={pick} />
          </div>
        </>
      )}
      <p className="hint">{t("mem.upiNote")}</p>
    </>
  );

  return (
    <div className="bg-glow">
      <Toran id="mem-toran" className="opacity-80" />
      <div className="container-page pt-6 pb-10 md:pt-8 md:pb-14 grid gap-8">
        <div className="grid gap-3 max-w-2xl mx-auto text-center justify-items-center">
          <p className="eyebrow">{t("mem.eyebrow")}</p>
          <h1 className="text-4xl md:text-5xl font-semibold">{t("pl.title")}</h1>
          {v?.isMember && (
            <p className="badge badge-ok text-sm">
              <BadgeCheck size={15} aria-hidden="true" />
              {v.plan && v.planUntil ? t("pl.current", { plan: planName(v.plan), date: when(v.planUntil, lang) }) : t("pl.currentOld")}
            </p>
          )}
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-semibold">
            <li className="flex items-center gap-1.5"><ShieldCheck size={16} className="text-rose" aria-hidden="true" />{t("mem.trust2")}</li>
            <li><a href="#how-pay" className="flex items-center gap-1.5 text-ink underline decoration-line underline-offset-4 hover:decoration-rose"><ReceiptText size={16} className="text-rose" aria-hidden="true" />{t("mem.trust3")}</a></li>
          </ul>
        </div>

        {status === "failed" && <p className="notice notice-bad max-w-2xl mx-auto" role="alert">{t("mem.failed")}</p>}
        {status === "pending" && <p className="notice notice-warn max-w-2xl mx-auto" role="status">{t("mem.pending")}</p>}

        {/* Step 1: the one-time registration fee. Once paid it shrinks to a tick. */}
        {registered ? (
          <p id="registration" className="flex items-center justify-center gap-2 font-semibold text-ok"><BadgeCheck size={18} aria-hidden="true" />{t("pl.regDone")}</p>
        ) : (
          <section id="registration" aria-labelledby="reg-h" className="scroll-mt-24 max-w-xl w-full mx-auto rounded-[22px] border-2 border-rose bg-surface p-6 shadow-[var(--shadow-lift)] grid gap-4">
            <div className="flex items-end justify-between gap-3">
              <div className="grid gap-0.5">
                <p className="text-sm font-bold text-rose-ink">{t("pl.regFirst", { price: price("registration") })}</p>
                <h2 id="reg-h" className="text-2xl font-semibold">{t("pl.regTitle")}</h2>
              </div>
              <p className="text-right leading-none"><span className="font-display text-4xl font-semibold">{price("registration")}</span><br /><span className="text-sm text-muted">{t("pl.regOnce")}</span></p>
            </div>
            <ul className="grid gap-2">
              {(["pl.reg1", "pl.reg2", "pl.reg3", "pl.reg4"] as Key[]).map((k) => <Tick key={k}>{line(k)}</Tick>)}
            </ul>
            <PayButton product="registration" label={signedIn ? t("pl.payReg", { price: price("registration") }) : t("nav.create")} primary gateway={gateway} signedIn={signedIn} />
          </section>
        )}

        {/* The three plans. Phones: three big buttons, one plan shown at a time (nothing hidden off to the side).
            Wider screens: side by side. Without :has() support, all three simply show. */}
        <div className="plans grid gap-4 max-w-5xl w-full mx-auto">
        <div role="radiogroup" aria-label={t("pl.pick")} className="md:hidden grid grid-cols-3 gap-2">
          {PLAN_IDS.map((id) => (
            <label key={id} className="plan-tab grid justify-items-center gap-0.5 rounded-2xl border-2 border-line bg-surface px-2 py-2.5 text-center cursor-pointer">
              <input type="radio" name="pv" value={id} defaultChecked={id === (v?.isMember && v.plan ? v.plan : "gold")} className="sr-only" />
              <span className="font-bold leading-tight">{planName(id)}</span>
              <span className="text-sm font-semibold opacity-80">{price(id)}</span>
            </label>
          ))}
        </div>
        <ul className="grid md:grid-cols-3 gap-4 pb-2">
          {PLAN_IDS.map((id) => {
            const Icon = ICON[id];
            const tone = TONE[id];
            const top = id === "gold";
            const mine = !!v?.isMember && v.plan === id;
            const lower = isLowerPlan(v?.plan, !!v?.isMember, id);
            return (
              <li key={id} data-plan={id} className={`rounded-[22px] border-2 ${tone.ring} bg-surface overflow-hidden grid content-start ${top ? "shadow-[var(--shadow-lift)]" : "shadow-card"}`}>
                <div className={`${tone.head} px-5 pt-5 pb-4 grid gap-1 relative`}>
                  {top && <span className="absolute top-4 right-4 badge bg-[#7a4a08] text-white text-xs"><Sparkles size={12} aria-hidden="true" />{t("pl.recommended")}</span>}
                  <span className={`grid place-items-center size-11 rounded-full ${tone.chip}`}><Icon size={22} aria-hidden="true" /></span>
                  <h2 className="text-2xl font-semibold mt-1">{planName(id)}</h2>
                  <p><span className="font-display text-4xl font-semibold">{price(id)}</span> <span className="text-muted font-semibold">/ {t("pl.months", { n: PLANS[id].months })}</span></p>
                </div>
                <div className="p-5 grid gap-4 content-start">
                  <ul className="grid gap-2 text-[0.95rem]">
                    {FEATURES[id].map((k) => <Tick key={k}>{line(k)}</Tick>)}
                  </ul>
                  {lower ? (
                    <p className="btn btn-secondary btn-lg w-full pointer-events-none opacity-70">{t("pl.have", { plan: planName(v!.plan!) })}</p>
                  ) : !registered && signedIn ? (
                    <a href="#registration" className="btn btn-secondary btn-lg w-full">{t("pl.needReg")}</a>
                  ) : (
                    <PayButton product={id} label={mine ? t("pl.renew", { n: PLANS[id].months }) : t("pl.choose", { plan: planName(id) })}
                      primary={top} gateway={gateway} signedIn={signedIn} />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        </div>
        <p className="text-center text-sm text-muted -mt-4 max-w-2xl mx-auto">
          {t("pl.planNote")} {gateway && (mock ? t("mem.test") : t("mem.cashfree"))}
        </p>

        {showUpi && (gateway && !claim ? (
          <details id="upi" open={!!rawPick} className="max-w-2xl w-full mx-auto scroll-mt-24 group rounded-2xl border border-line bg-surface">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              <span id="upi-title">{t("mem.upiOr")}</span>
              <ChevronDown size={18} className="text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="grid gap-6 px-5 pb-5">{upiBody}</div>
          </details>
        ) : (
          <section id="upi" className="card p-6 md:p-8 grid gap-6 max-w-3xl w-full mx-auto scroll-mt-24" aria-labelledby="upi-title">
            <h2 id="upi-title" className="text-2xl font-semibold">{gateway ? t("mem.upiOr") : t("mem.upiTitle")}</h2>
            {upiBody}
          </section>
        ))}

        <RefundFold t={t} />
      </div>
    </div>
  );
}

function RefundFold({ t }: { t: T }) {
  return (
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
  );
}
