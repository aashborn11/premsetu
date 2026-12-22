import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, BookOpenCheck, Camera, Check, FileLock2, Flag, Globe, House, IdCard, PencilLine, PhoneCall, Plus, ShieldBan, Store, UsersRound, X } from "lucide-react";
import { ClosingPanel } from "@/components/closing-panel";
import { Mark, type MarkName } from "@/components/mark";
import type { T } from "@/lib/i18n-dict";
import { BUSINESS } from "@/lib/business";
import { pricePaise } from "@/lib/plans";
import { rupees } from "@/lib/fields";
import { WhoSees } from "@/components/who-sees";

// The PremSetu story, told in blocks shared by the home page, /how-it-works and /verified.
// Hard rules for this copy: no names, no contact details, no member data, no prices or figures.
// Style rule since Round 118: show the short line, put the rest behind a tap.

function More({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 font-bold no-underline hover:underline">
      {children}<ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

function Score({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${ok ? "bg-ok-soft text-ok" : "bg-sunken text-muted"}`}>
      {ok ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : <X size={13} strokeWidth={3} aria-hidden="true" />}
      <span className={ok ? "" : "line-through decoration-1"}>{label}</span>
    </span>
  );
}

/** Relatives, big websites, local bureaus, PremSetu: trust and choice at a glance. Tap a card for the why. */
export function ProblemSection({ t }: { t: T }) {
  const items = [
    { icon: UsersRound, title: t("st.prob1t"), body: t("st.prob1b"), trust: true, choice: false },
    { icon: Globe, title: t("st.prob2t"), body: t("st.prob2b"), trust: false, choice: true },
    { icon: Store, title: t("st.prob3t"), body: t("st.prob3b"), trust: true, choice: false },
  ];
  return (
    <section className="container-page py-16 md:py-20 grid gap-8" aria-labelledby="problem">
      <div className="grid gap-3 max-w-3xl">
        <p className="eyebrow">{t("st.probEyebrow")}</p>
        <h2 id="problem" className="text-3xl sm:text-4xl font-semibold">{t("st.probTitle")}</h2>
      </div>
      <ul className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {items.map((it, i) => (
          <li key={it.title} className={i === 2 ? "col-span-2 lg:col-span-1" : ""}>
            <details className="group h-full rounded-[20px] border border-line bg-surface p-4 sm:p-5 transition open:shadow-[var(--shadow-card)]">
              <summary className="list-none cursor-pointer grid gap-3 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-bold"><it.icon size={18} className="text-muted shrink-0" aria-hidden="true" />{it.title}</span>
                  <Plus size={16} aria-hidden="true" className="text-muted shrink-0 group-open:rotate-45 transition" />
                </span>
                <span className="flex flex-wrap gap-1.5">
                  <Score ok={it.trust} label={t("st.trust")} />
                  <Score ok={it.choice} label={t("st.choice")} />
                </span>
              </summary>
              <p className="mt-3 text-sm text-muted">{it.body}</p>
            </details>
          </li>
        ))}
        <li className="col-span-2 lg:col-span-1 rounded-[20px] border-2 border-rose bg-rose-soft/50 p-4 sm:p-5 grid gap-3 content-start">
          <span className="flex items-center gap-2 font-bold text-rose-ink"><BadgeCheck size={18} aria-hidden="true" />PremSetu</span>
          <span className="flex flex-wrap gap-1.5">
            <Score ok label={t("st.trust")} />
            <Score ok label={t("st.choice")} />
          </span>
          <p className="text-sm text-rose-ink">{t("st.probGap")}</p>
        </li>
      </ul>
    </section>
  );
}

/** Setu Verified: the four checks inside a certificate-like panel; each opens on tap. */
export function VerifiedSection({ t, more = true }: { t: T; more?: boolean }) {
  const checks = BUSINESS.idChecks ? [
    { icon: IdCard, title: t("st.v1t"), body: t("st.v1b") },
    { icon: Camera, title: t("st.v2t"), body: t("st.v2b") },
    { icon: PhoneCall, title: t("st.v3t"), body: t("st.v3b") },
    { icon: House, title: t("st.v4t"), body: t("st.v4b") },
  ] : [
    { icon: BookOpenCheck, title: t("st.n1t"), body: t("st.n1b") },
    { icon: Camera, title: t("st.n2t"), body: t("st.n2b") },
    { icon: PencilLine, title: t("st.n3t"), body: t("st.n3b") },
    { icon: Flag, title: t("st.n4t"), body: t("st.n4b") },
  ];
  return (
    <section className="bg-surface border-y border-line" aria-labelledby="verified">
      <div className="container-page py-16 md:py-20 grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
        <div className="grid gap-4 content-start">
          <p className="eyebrow">{t("st.verEyebrow")}</p>
          <h2 id="verified" className="text-3xl sm:text-4xl font-semibold">{t("st.verTitle")}</h2>
          {more && <p><More href="/verified">{t("st.verCta")}</More></p>}
          <span className="arch mt-2 hidden w-64 lg:block"><Image src="/art/scenes/step-verify.webp" alt="" width={600} height={720} sizes="16rem" className="block h-auto w-full" /></span>
        </div>
        {/* A double gold rule, like the border of a printed certificate. */}
        <div className="rounded-[22px] border border-saffron/60 p-1.5">
          <div className="rounded-[18px] border border-saffron/40 bg-page p-4 sm:p-6 grid gap-3">
            {checks.map((c, i) => (
              <details key={c.title} open={i === 0} className="group rounded-2xl border border-line bg-surface px-4 py-3 open:border-rose/40">
                <summary className="list-none cursor-pointer flex items-center gap-3 [&::-webkit-details-marker]:hidden">
                  <span className="icon-tile !size-9 !rounded-full" aria-hidden="true"><c.icon size={17} /></span>
                  <span className="flex-1 font-bold">{c.title}</span>
                  <Plus size={18} aria-hidden="true" className="text-muted shrink-0 group-open:rotate-45 transition" />
                </summary>
                <p className="mt-2 pl-12 text-sm text-muted">{c.body}</p>
              </details>
            ))}
            <p className="flex gap-2 items-start text-sm text-muted pt-1"><ShieldBan size={16} className="mt-0.5 shrink-0 text-rose" aria-hidden="true" />{t(BUSINESS.idChecks ? "st.verNever" : "st.nNever")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

const STEP_LINKS = ["/register", "/verified", "/browse", "/safety", "/register"] as const;
const STEP_ART = ["register", "verify", "shortlist", "meet", "rishta"] as const;

/** The five steps as an accordion: the short line shows, the detail and link open on tap. */
export function StepsSection({ t, title, signedIn = false }: { t: T; title: string; signedIn?: boolean }) {
  const steps = ([1, 2, 3, 4, 5] as const).map((n, i) => ({
    title: t(`st.s${n}t`),
    body: n === 1 ? `${t("st.s1b")} ${t("st.s1fee", { price: rupees(pricePaise("registration")) })}` : n === 2 && !BUSINESS.idChecks ? t("st.n2step") : t(`st.s${n}b`),
    cta: signedIn && n === 1 ? t("st.s1cMember") : signedIn && n === 5 ? t("st.s5cMember") : t(`st.s${n}c`),
    href: signedIn && n === 1 ? "/me/edit" : signedIn && n === 5 ? "/me" : STEP_LINKS[i]!,
  }));
  // Signed in, step 1 is done, so the steps open at "find" instead.
  const openAt = signedIn ? 2 : 0;
  return (
    <section className="grid gap-6 content-start" aria-labelledby="steps">
      <h2 id="steps" className="text-3xl sm:text-4xl font-semibold">{title}</h2>
      <ol className="grid gap-3">
        {steps.map((s, i) => (
          <li key={s.title}>
            <details id={`step-${i + 1}`} open={i === openAt} className="scroll-mt-24 group card px-4 py-4 sm:px-5 open:shadow-[var(--shadow-card)]">
              <summary className="list-none cursor-pointer grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3.5 [&::-webkit-details-marker]:hidden">
                <span className="relative block size-14">
                  <Image src={`/art/scenes/step-${STEP_ART[i]}.webp`} alt="" width={600} height={720} sizes="56px" className="size-14 rounded-full border-2 border-gold object-cover object-[50%_70%]" />
                  {signedIn && i === 0 && (
                    <span className="absolute -bottom-0.5 -right-0.5 grid size-6 place-items-center rounded-full border-2 border-surface bg-ok text-white">
                      <Check size={13} strokeWidth={3} aria-hidden="true" />
                      <span className="sr-only">{t("st.doneStep")}</span>
                    </span>
                  )}
                </span>
                <span className="flex items-baseline gap-2">
                  <span className="font-display text-xl font-semibold text-saffron-ink">{i + 1}</span>
                  <span className="text-lg font-bold">{s.title}</span>
                </span>
                <Plus size={18} aria-hidden="true" className="text-muted group-open:rotate-45 transition" />
              </summary>
              <div className="mt-4 grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
                <span className="arch block"><Image src={`/art/scenes/step-${STEP_ART[i]}.webp`} alt="" width={600} height={720} sizes="(min-width: 640px) 11rem, 7.5rem" className="block h-auto w-full" /></span>
                <div className="grid gap-3 justify-items-start">
                  <p className="text-muted">{s.body}</p>
                  <Link href={s.href} className="btn btn-secondary btn-sm btn-wrap">{s.cta}<ArrowRight size={15} aria-hidden="true" /></Link>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Online, office, village camp. */
export function RegisterWays({ t }: { t: T }) {
  const ways: { art: MarkName; title: string; body: string }[] = [
    { art: "online", title: t("st.reg1t"), body: t("st.reg1b") },
    { art: "office", title: t("st.reg2t"), body: t("st.reg2b") },
    { art: "camp", title: t("st.reg3t"), body: t("st.reg3b") },
  ];
  return (
    <section className="grid gap-5 content-start lg:sticky lg:top-24" aria-labelledby="ways">
      <h2 id="ways" className="text-2xl sm:text-3xl font-semibold">{t("st.regTitle")}</h2>
      {/* Phones and tablets: three across, names only. Beside the steps on a computer: a row each, with the detail. */}
      <ul className="grid grid-cols-3 gap-3 lg:grid-cols-1 lg:gap-5">
        {ways.map((w) => (
          <li key={w.title} className="grid justify-items-center gap-2 text-center lg:grid-cols-[7rem_1fr] lg:items-center lg:gap-5 lg:text-left lg:justify-items-start">
            <Mark name={w.art} className="size-24 sm:size-32 lg:size-28" />
            <span className="grid gap-1">
              <span className="font-bold leading-tight lg:text-lg">{w.title}</span>
              <span className="hidden text-muted lg:block">{w.body}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Why families meet in person, plus the personal adviser option (behind a tap). */
export function MeetSection({ t }: { t: T }) {
  return (
    <section className="container-page py-16 md:py-20" aria-labelledby="meet">
      <div className="overflow-hidden rounded-[28px] bg-sand grid md:grid-cols-[1.3fr_1fr] items-end gap-6 px-6 pt-10 sm:px-12 sm:pt-14">
        <div className="grid gap-4 justify-items-start pb-10 sm:pb-14 text-sand-muted">
          <p className="eyebrow !text-sand-muted">{t("st.meetEyebrow")}</p>
          <h2 id="meet" className="text-3xl sm:text-4xl font-semibold text-sand-ink">{t("st.meetTitle")}</h2>
          <details className="group rounded-[18px] bg-sand-edge/70 px-5 py-4 max-w-xl w-full">
            <summary className="list-none cursor-pointer flex items-center justify-between gap-3 font-bold text-sand-ink [&::-webkit-details-marker]:hidden">
              {t("st.advT")}
              <Plus size={18} aria-hidden="true" className="shrink-0 group-open:rotate-45 transition" />
            </summary>
            <p className="mt-2">{t("st.advB")}</p>
            <p className="mt-2 text-sand-ink"><More href="/contact">{t("st.advCta")}</More></p>
          </details>
        </div>
        <span className="arch mx-auto mb-[-1px] block w-52 !rounded-b-none !border-b-0 sm:w-64 md:w-full md:max-w-[21rem]">
          <Image src="/art/scenes/step-meet.webp" alt="" width={600} height={720} sizes="(min-width: 768px) 21rem, 16rem" className="block h-auto w-full" />
        </span>
      </div>
    </section>
  );
}

/** Privacy and consent on the dark plum band: the viewer toggle plus the promises as short lines. */
export function PrivacySection({ t, title }: { t: T; title: string }) {
  const items = [
    { icon: FileLock2, title: t("st.pvConsentT") },
    { icon: ShieldBan, title: t("home.pv3t") },
    ...(BUSINESS.idChecks ? [{ icon: Check, title: t("st.pvGov") }] : []),
  ];
  return (
    <section className="bg-plum text-white" aria-labelledby="privacy">
      <div className="container-page py-16 md:py-20 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div className="grid gap-4 content-start">
          <p className="eyebrow !text-[#f0c27a]">{t("home.privacyEyebrow")}</p>
          <h2 id="privacy" className="text-3xl sm:text-4xl font-semibold">{title}</h2>
          <p className="text-white/80 text-lg">{t("home.ws.lead")}</p>
          <ul className="grid gap-2">
            {items.map((p) => (
              <li key={p.title} className="flex gap-2.5 items-start text-white/85">
                <p.icon size={18} className="mt-0.5 shrink-0 text-[#f0c27a]" aria-hidden="true" />{p.title}
              </li>
            ))}
          </ul>
          <p className="[&_a]:text-white"><More href="/privacy">{t("st.pvMore")}</More></p>
        </div>
        <WhoSees
          l={{
            title,
            roles: [t("home.ws.visitor"), t("home.ws.member"), t("home.ws.match")],
            rows: [t("home.ws.r1"), t("home.ws.r2"), t("home.ws.r3"), t("home.ws.r4")],
            shown: t("home.ws.shown"),
            hidden: t("home.ws.hidden"),
            photoNote: t("home.ws.photoNote"),
          }}
        />
      </div>
    </section>
  );
}

/** Closing call to action for the story pages. */
export function FinalCta({ t, title, signedIn = false }: { t: T; title?: string; signedIn?: boolean }) {
  if (signedIn) {
    return (
      <ClosingPanel title={t("st.finalMemberTitle")} tagline={false}>
        <Link href="/browse" className="btn btn-primary btn-lg">{t("nav.browse")}<ArrowRight size={18} aria-hidden="true" /></Link>
        <Link href="/me" className="btn btn-secondary btn-lg">{t("me.title")}</Link>
      </ClosingPanel>
    );
  }
  return (
    <ClosingPanel title={title ?? t("st.finalTitle")}>
      <Link href="/register" className="btn btn-primary btn-lg">{t("home.ctaCreate")}<ArrowRight size={18} aria-hidden="true" /></Link>
      <Link href="/browse" className="btn btn-secondary btn-lg">{t("home.ctaLook")}</Link>
    </ClosingPanel>
  );
}
