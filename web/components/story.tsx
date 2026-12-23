import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, Camera, Check, FileLock2, Flag, House, IdCard, PencilLine, PhoneCall, ShieldBan } from "lucide-react";
import { Mark, type MarkName } from "@/components/mark";
import type { T } from "@/lib/i18n-dict";
import { BUSINESS } from "@/lib/business";
import { pricePaise } from "@/lib/plans";
import { rupees } from "@/lib/fields";
import { WhoSees } from "@/components/who-sees";

// The PremSetu story, told in blocks shared by /how-it-works and /verified.
// Hard rules for this copy: no names, no contact details, no member data, no prices or figures.
// Style rule since Round 403: few words, and all of them in sight. Nothing is folded away behind a plus sign.

function More({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-9 items-center gap-1.5 font-bold no-underline hover:underline">
      {children}<ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

/** The four checks, set out like a printed certificate: a double gold rule and every line in the open. */
export function VerifiedSection({ t }: { t: T }) {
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
    <section className="container-page pt-4 pb-14 md:pb-20" aria-label={t("st.verEyebrow")}>
      <div className="rounded-[26px] border border-saffron/70 bg-surface p-1.5">
        <div className="rounded-[21px] border border-saffron/50 px-5 py-7 sm:px-10 sm:py-10 grid gap-8">
          <ol className="grid gap-x-14 gap-y-7 md:grid-cols-2">
            {checks.map((c) => (
              <li key={c.title} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3.5">
                <c.icon size={30} strokeWidth={1.5} className="mt-0.5 text-rose" aria-hidden="true" />
                <div className="grid gap-1 content-start">
                  <h2 className="text-xl sm:text-2xl">{c.title}</h2>
                  <p className="text-muted">{c.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="flex gap-3 items-start border-t border-gold/60 pt-5 font-semibold"><ShieldBan size={20} className="mt-0.5 shrink-0 text-rose" aria-hidden="true" />{t(BUSINESS.idChecks ? "st.verNever" : "st.nNever")}</p>
        </div>
      </div>
    </section>
  );
}

const STEP_LINKS = ["/register", "/verified", "/browse", "/safety", "/register"] as const;
const STEP_ART = ["register", "verify", "shortlist", "meet", "rishta"] as const;

/** The five steps, one under the other with the picture changing sides, like crossing a bridge plank by plank. */
export function StepsSection({ t, signedIn = false }: { t: T; signedIn?: boolean }) {
  const steps = ([1, 2, 3, 4, 5] as const).map((n, i) => ({
    title: t(`st.s${n}t`),
    body: n === 1 ? `${t("st.s1b")} ${t("st.s1fee", { price: rupees(pricePaise("registration")) })}` : n === 2 && !BUSINESS.idChecks ? t("st.n2step") : t(`st.s${n}b`),
    more: n === 2 && !BUSINESS.idChecks ? null : t(`st.s${n}d`),
    cta: signedIn && n === 1 ? t("st.s1cMember") : signedIn && n === 5 ? t("st.s5cMember") : t(`st.s${n}c`),
    href: signedIn && n === 1 ? "/me/edit" : signedIn && n === 5 ? "/me" : STEP_LINKS[i]!,
    // Signed in, step 1 is behind you.
    done: signedIn && n === 1,
  }));
  return (
    <ol className="container-page grid gap-12 pt-4 pb-14 md:gap-6 md:pb-20" aria-label={t("st.five")}>
      {steps.map((s, i) => (
        <li key={s.title} id={`step-${i + 1}`} className={`scroll-mt-24 grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-10 md:mx-auto md:w-full md:max-w-4xl md:gap-16 ${i % 2 ? "md:grid-cols-[minmax(0,1fr)_18rem]" : "md:grid-cols-[18rem_minmax(0,1fr)]"}`}>
          <span className={`arch block self-start ${i % 2 ? "md:order-2" : ""}`}><Image src={`/art/scenes/step-${STEP_ART[i]}.webp`} alt="" width={600} height={720} sizes="(min-width: 768px) 18rem, (min-width: 640px) 12rem, 7.5rem" className="block h-auto w-full" priority={i < 2} /></span>
          <div className="grid gap-2 justify-items-start">
            <p className="font-display text-5xl leading-none text-saffron-ink md:text-7xl" aria-hidden="true">{i + 1}</p>
            <h2 className="text-[1.9rem] md:text-5xl">{s.title}{s.done && <span className="ml-2 inline-grid size-7 place-items-center rounded-full bg-ok align-middle text-white"><Check size={16} strokeWidth={3} aria-hidden="true" /><span className="sr-only">{t("st.doneStep")}</span></span>}</h2>
            <p className="text-lg">{s.body}</p>
            {s.more && <p className="text-muted max-sm:hidden">{s.more}</p>}
            <More href={s.href}>{s.cta}</More>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Online, office, village camp: and the family's side of it, because plenty of people will not do this on a screen. */
export function RegisterWays({ t }: { t: T }) {
  const ways: { art: MarkName; title: string; body: string }[] = [
    { art: "online", title: t("st.reg1t"), body: t("st.reg1b") },
    { art: "office", title: t("st.reg2t"), body: t("st.reg2b") },
    { art: "camp", title: t("st.reg3t"), body: t("st.reg3b") },
  ];
  return (
    <section className="bg-sand text-sand-ink" aria-labelledby="ways">
      <div className="container-page grid gap-9 py-14 md:py-20">
        <h2 id="ways" className="text-4xl sm:text-5xl md:text-center">{t("st.regTitle")}</h2>
        <ul className="grid gap-6 md:grid-cols-3 md:gap-10">
          {ways.map((w) => (
            <li key={w.title} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-4 md:grid-cols-1 md:justify-items-center md:text-center">
              <Mark name={w.art} className="size-22 md:size-40" />
              <span className="grid gap-1">
                <span className="text-xl font-bold leading-tight">{w.title}</span>
                <span className="text-sand-muted">{w.body}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="grid gap-2 border-t border-sand-ink/20 pt-7 md:grid-cols-2 md:gap-12">
          <h3 className="font-display text-2xl leading-tight md:text-3xl">{t("st.meetTitle")}</h3>
          <div className="grid gap-1 justify-items-start"><p>{t("st.advB")}</p><More href="/contact">{t("st.advCta")}</More></div>
        </div>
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
          <h2 id="privacy" className="text-4xl sm:text-5xl">{title}</h2>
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

/** The end of a story page: one line and the next step, on the maroon band. */
export function FinalCta({ t, signedIn = false }: { t: T; signedIn?: boolean }) {
  return (
    <section className="bg-action text-white" aria-labelledby="final">
      <div className="container-page flex flex-col items-start gap-6 py-12 md:flex-row md:items-center md:justify-between md:py-16">
        <h2 id="final" className="text-4xl sm:text-5xl">{t(signedIn ? "st.finalMemberTitle" : "st.finalTitle")}</h2>
        <div className="flex flex-wrap gap-3">
          <Link href={signedIn ? "/browse" : "/register"} className="btn btn-on-dark btn-lg">{t(signedIn ? "nav.browse" : "home.ctaCreate")}<ArrowRight size={18} aria-hidden="true" /></Link>
          <Link href={signedIn ? "/me" : "/browse"} className="btn btn-lg border-white/50 text-white hover:bg-white/10 hover:text-white">{t(signedIn ? "me.title" : "home.ctaLook")}</Link>
        </div>
      </div>
    </section>
  );
}
