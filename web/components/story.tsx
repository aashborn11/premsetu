import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Camera, Check, FileLock2, Globe, House, IdCard, ImageIcon, Laptop, Landmark, PhoneCall, PhoneOff, ShieldBan, Store, Tent, UsersRound } from "lucide-react";
import type { T } from "@/lib/i18n-dict";

// The PremSetu story, told in blocks shared by the home page, /how-it-works and /verified.
// Hard rules for this copy: no names, no contact details, no member data, no prices or figures.

function More({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 font-bold no-underline hover:underline">
      {children}<ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

/** Relatives, big websites, local bureaus: what each gets right and what it misses. */
export function ProblemSection({ t }: { t: T }) {
  const items = [
    { icon: UsersRound, title: t("st.prob1t"), body: t("st.prob1b") },
    { icon: Globe, title: t("st.prob2t"), body: t("st.prob2b") },
    { icon: Store, title: t("st.prob3t"), body: t("st.prob3b") },
  ];
  return (
    <section className="container-page py-16 md:py-20 grid gap-10" aria-labelledby="problem">
      <div className="grid gap-3 max-w-3xl">
        <p className="eyebrow">{t("st.probEyebrow")}</p>
        <h2 id="problem" className="text-3xl sm:text-4xl font-semibold">{t("st.probTitle")}</h2>
      </div>
      <ul className="grid gap-6 md:grid-cols-3 md:gap-8">
        {items.map((it) => (
          <li key={it.title} className="grid gap-2 border-t-2 border-line-strong pt-4 content-start">
            <p className="flex items-center gap-2 font-bold text-lg">
              <it.icon size={20} className="text-muted" aria-hidden="true" />{it.title}
            </p>
            <p className="text-muted">{it.body}</p>
          </li>
        ))}
      </ul>
      <p className="font-display text-2xl sm:text-3xl leading-snug max-w-3xl border-l-4 border-rose pl-5">{t("st.probGap")}</p>
    </section>
  );
}

/** Setu Verified: the four checks, shown as a certificate-like panel. */
export function VerifiedSection({ t, more = true }: { t: T; more?: boolean }) {
  const checks = [
    { icon: IdCard, title: t("st.v1t"), body: t("st.v1b") },
    { icon: Camera, title: t("st.v2t"), body: t("st.v2b") },
    { icon: PhoneCall, title: t("st.v3t"), body: t("st.v3b") },
    { icon: House, title: t("st.v4t"), body: t("st.v4b") },
  ];
  return (
    <section className="bg-surface border-y border-line" aria-labelledby="verified">
      <div className="container-page py-16 md:py-20 grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
        <div className="grid gap-4 content-start">
          <p className="eyebrow">{t("st.verEyebrow")}</p>
          <h2 id="verified" className="text-3xl sm:text-4xl font-semibold">{t("st.verTitle")}</h2>
          <p className="text-lg text-muted">{t("st.verLead")}</p>
          <p className="text-sm text-muted border-t border-line pt-4">{t("st.verNever")}</p>
          {more && <p><More href="/verified">{t("st.verCta")}</More></p>}
        </div>
        {/* A double gold rule, like the border of a printed certificate. */}
        <div className="rounded-[22px] border border-[#c9a24a]/60 p-1.5">
          <div className="rounded-[18px] border border-[#c9a24a]/40 bg-page p-6 sm:p-8 grid gap-6">
            <p className="flex items-center gap-3">
              <span className="grid place-items-center size-12 rounded-full border-2 border-[#c9a24a]/70 text-rose" aria-hidden="true">
                <BadgeCheck size={26} />
              </span>
              <span className="font-display text-2xl font-semibold">{t("st.verEyebrow")}</span>
            </p>
            <ul className="grid gap-5 sm:grid-cols-2">
              {checks.map((c) => (
                <li key={c.title} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3">
                  <span className="grid place-items-center size-9 rounded-full bg-rose-soft text-rose" aria-hidden="true"><c.icon size={18} /></span>
                  <div className="grid gap-1">
                    <h3 className="font-bold">{c.title}</h3>
                    <p className="text-muted text-sm">{c.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

const STEP_LINKS = ["/register", "/verified", "/browse", "/safety", "/register"] as const;

/** The five steps. Short form for the home page; `detailed` adds a paragraph and a link per step. */
export function StepsSection({ t, detailed = false, title }: { t: T; detailed?: boolean; title: string }) {
  const steps = ([1, 2, 3, 4, 5] as const).map((n, i) => ({
    title: t(`st.s${n}t`),
    body: t(`st.s${n}b`),
    detail: t(`st.s${n}d`),
    cta: t(`st.s${n}c`),
    href: STEP_LINKS[i]!,
  }));
  return (
    <section className="container-page py-16 md:py-20 grid gap-10" aria-labelledby="steps">
      <div className="grid gap-3 max-w-2xl">
        <h2 id="steps" className="text-3xl sm:text-4xl font-semibold">{title}</h2>
        <p className="text-lg text-muted">{t("st.stepsLead")}</p>
      </div>
      <ol className={detailed ? "grid gap-0" : "grid gap-6 md:grid-cols-5 md:gap-6"}>
        {steps.map((s, i) =>
          detailed ? (
            <li key={s.title} id={`step-${i + 1}`} className="scroll-mt-24 grid grid-cols-[3.5rem_minmax(0,1fr)] sm:grid-cols-[5rem_minmax(0,1fr)] gap-x-4 border-t border-line py-7">
              <span aria-hidden="true" className="font-display text-4xl sm:text-5xl font-semibold leading-none text-saffron-ink">{String(i + 1).padStart(2, "0")}</span>
              <div className="grid gap-2 max-w-2xl">
                <h3 className="text-2xl font-semibold">{s.title}</h3>
                <p className="text-lg">{s.body}</p>
                <p className="text-muted">{s.detail}</p>
                <p className="pt-1"><More href={s.href}>{s.cta}</More></p>
              </div>
            </li>
          ) : (
            <li key={s.title} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-3 md:grid-cols-1 md:gap-y-3 content-start">
              <span aria-hidden="true" className="font-display text-4xl md:text-5xl font-semibold leading-none text-saffron-ink">{String(i + 1).padStart(2, "0")}</span>
              <div className="grid gap-1 md:border-t md:border-line-strong md:pt-3">
                <h3 className="font-bold text-lg">{s.title}</h3>
                <p className="text-muted">{s.body}</p>
              </div>
            </li>
          ),
        )}
      </ol>
      {!detailed && (
        <div className="flex flex-wrap gap-3">
          <Link href="/register" className="btn btn-primary">{t("st.s1c")}<ArrowRight size={18} aria-hidden="true" /></Link>
          <Link href="/how-it-works" className="btn btn-secondary">{t("st.stepsCta")}</Link>
        </div>
      )}
    </section>
  );
}

/** Online, office, village camp. */
export function RegisterWays({ t }: { t: T }) {
  const ways = [
    { icon: Laptop, title: t("st.reg1t"), body: t("st.reg1b") },
    { icon: Landmark, title: t("st.reg2t"), body: t("st.reg2b") },
    { icon: Tent, title: t("st.reg3t"), body: t("st.reg3b") },
  ];
  return (
    <section className="container-page pb-16 md:pb-20 grid gap-6" aria-labelledby="ways">
      <h2 id="ways" className="text-2xl sm:text-3xl font-semibold">{t("st.regTitle")}</h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {ways.map((w) => (
          <li key={w.title} className="card p-5 grid gap-2 content-start">
            <w.icon size={22} className="text-rose" aria-hidden="true" />
            <h3 className="font-bold text-lg">{w.title}</h3>
            <p className="text-muted">{w.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Why families meet in person, plus the personal adviser option. */
export function MeetSection({ t, art = ["joseph", "sneha"] }: { t: T; art?: readonly [string, string] }) {
  return (
    <section className="container-page py-16 md:py-20" aria-labelledby="meet">
      <div className="overflow-hidden rounded-[28px] bg-sand grid md:grid-cols-[1.3fr_1fr] items-end gap-6 px-6 pt-10 sm:px-12 sm:pt-14">
        <div className="grid gap-5 justify-items-start pb-10 sm:pb-14 text-sand-muted">
          <p className="eyebrow !text-sand-muted">{t("st.meetEyebrow")}</p>
          <h2 id="meet" className="text-3xl sm:text-4xl font-semibold text-sand-ink">{t("st.meetTitle")}</h2>
          <p className="text-lg max-w-xl">{t("st.meetBody")}</p>
          <div className="grid gap-2 rounded-[18px] bg-sand-edge/70 p-5 max-w-xl">
            <h3 className="font-bold text-sand-ink text-lg">{t("st.advT")}</h3>
            <p>{t("st.advB")}</p>
            <p className="text-sand-ink"><More href="/contact">{t("st.advCta")}</More></p>
          </div>
          <p className="text-sm">{t("st.local")}</p>
        </div>
        <div aria-hidden="true" className="hidden md:grid grid-cols-2 gap-4 items-end self-end">
          {art.map((a, i) => (
            <div key={a} className={`relative overflow-hidden rounded-t-full border-[5px] border-b-0 border-sand-edge ${i === 0 ? "aspect-[3/4.2]" : "aspect-[3/5]"}`}>
              <Image src={`/art/${a}.webp`} alt="" fill sizes="12rem" className="object-cover" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Privacy and consent on the dark plum band. */
export function PrivacySection({ t, title, lead }: { t: T; title: string; lead: string }) {
  const items = [
    { icon: FileLock2, title: t("st.pvConsentT"), body: t("st.pvConsentB") },
    { icon: PhoneOff, title: t("home.pv1t"), body: t("home.pv1b") },
    { icon: ImageIcon, title: t("home.pv2t"), body: t("home.pv2b") },
    { icon: ShieldBan, title: t("home.pv3t"), body: t("home.pv3b") },
  ];
  return (
    <section className="bg-plum text-white" aria-labelledby="privacy">
      <div className="container-page py-16 md:py-20 grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div className="grid gap-4 content-start">
          <p className="eyebrow !text-[#ffb3c9]">{t("home.privacyEyebrow")}</p>
          <h2 id="privacy" className="text-3xl sm:text-4xl font-semibold">{title}</h2>
          <p className="text-white/80 text-lg">{lead}</p>
          <p className="flex gap-2 items-start text-white/80 border-t border-white/15 pt-4">
            <Check size={18} className="mt-1 shrink-0 text-[#ffb3c9]" aria-hidden="true" />{t("st.pvGov")}
          </p>
          <p className="[&_a]:text-white"><More href="/privacy">{t("st.pvMore")}</More></p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map((p) => (
            <li key={p.title} className="grid gap-2 content-start rounded-[20px] bg-white/[0.06] border border-white/10 p-5">
              <span className="grid place-items-center size-10 rounded-full border border-white/20 text-[#ffb3c9]" aria-hidden="true"><p.icon size={19} /></span>
              <h3 className="font-bold">{p.title}</h3>
              <p className="text-white/75">{p.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Closing call to action for the story pages. */
export function FinalCta({ t, title, body }: { t: T; title?: string; body?: string }) {
  return (
    <section className="container-page pb-16 md:pb-20">
      <div className="rounded-[28px] border-2 border-rose bg-surface shadow-[var(--shadow-lift)] p-8 sm:p-12 grid gap-5 justify-items-start">
        <h2 className="text-3xl sm:text-4xl font-semibold">{title ?? t("st.finalTitle")}</h2>
        <p className="text-lg text-muted max-w-2xl">{body ?? t("st.finalBody")}</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/register" className="btn btn-primary btn-lg">{t("home.ctaCreate")}<ArrowRight size={18} aria-hidden="true" /></Link>
          <Link href="/browse" className="btn btn-secondary btn-lg">{t("home.ctaLook")}</Link>
        </div>
        <p className="font-display text-xl text-rose" lang="hi">रिश्तों का प्रेम सेतु</p>
      </div>
    </section>
  );
}
