import Link from "next/link";
import { KundaliTeaser } from "@/components/kundali-teaser";
import { babaReady } from "@/lib/astro/baba";
import { redirect } from "next/navigation";
import { ArrowRight, BadgeCheck, Lock, Search, Users, UsersRound } from "lucide-react";
import { currentViewer } from "@/lib/session";
import { getLang, getT } from "@/lib/i18n";
import { pick, relLabel } from "@/lib/i18n-dict";
import { EXAMPLE_KEYS } from "@/lib/i18n-keys";
import { ExampleRishta } from "@/components/example-rishta";
import { RELIGIONS } from "@/lib/fields";
import { Toran, Petals } from "@/components/festive";
import Image from "next/image";
import { ClosingPanel } from "@/components/closing-panel";
import { pricePaise } from "@/lib/plans";
import { rupees } from "@/lib/fields";

export const dynamic = "force-dynamic";

// Every picture here is drawn in code by scripts/art (fictional people, never members).
const QS_RANGES: [number, number][] = [[21, 25], [25, 30], [28, 33], [30, 35], [35, 45]];
const QS_RELIGIONS = RELIGIONS.filter((r) => r !== "Other");

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const [{ deleted }, viewer, t] = await Promise.all([searchParams, currentViewer(), getT()]);
  // Signed in with a profile: the app's home is "For you" (/me). The pitch is for visitors.
  if (viewer?.hasProfile) redirect("/me");

  const promises = [
    { Icon: BadgeCheck, label: t("home.p1") },
    { Icon: Lock, label: t("home.p2") },
    { Icon: UsersRound, label: t("home.p3") },
    { Icon: Users, label: t("home.p4") },
  ];
  const steps = [
    { art: "register", label: t("st.s1t") },
    { art: "verify", label: t("st.s2t") },
    { art: "shortlist", label: t("st.s3t") },
    { art: "meet", label: t("st.s4t") },
    { art: "rishta", label: t("st.s5t") },
  ];

  return (
    <>
      {deleted && (
        <div className="container-page pt-6">
          <p className="notice notice-ok" role="status">{t("home.deleted")}</p>
        </div>
      )}

      {/* Hero: the tagline over the bridge picture (dawn, or evening in the dark theme), and the search on the water. */}
      <section className="hero relative isolate overflow-hidden">
        <div aria-hidden="true" className="hero-scene" />
        <Petals />
        <Toran id="hero-toran" tall className="relative opacity-95" />
        <div className="container-page relative grid justify-items-center gap-3 pt-3 text-center sm:gap-4 md:pt-4">
          <p className="font-display text-xl text-tagline sm:text-2xl" lang="hi">रिश्तों का प्रेम सेतु</p>
          <h1 className="max-w-[11ch] text-[2.7rem] leading-[1.02] font-semibold text-brand-ink sm:max-w-none sm:text-5xl lg:text-[4rem]">{t("home.title")}</h1>
          <p className="text-lg font-semibold text-brand-ink sm:text-xl">{t("home.eyebrow")}</p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1 sm:gap-3">
            <Link href="/register" className="btn btn-primary btn-lg max-sm:px-5">{t("home.ctaCreate")}<ArrowRight size={18} aria-hidden="true" /></Link>
            <Link href="/browse" className="btn btn-secondary btn-lg max-sm:px-5">{t("home.ctaLook")}</Link>
          </div>
        </div>
        <div aria-hidden="true" className="hero-gap" />

        {/* One search bar: who, age, faith, go. A plain GET form to /browse. */}
        <div className="container-page relative pb-6 md:pb-8">
          <form action="/browse" method="get" aria-label={t("home.qs.title")}
            className="grid gap-3 rounded-[24px] border border-gold/60 bg-surface p-3 sm:p-4 shadow-[var(--shadow-lift)] md:grid-cols-[1.25fr_1fr_1fr_auto] md:items-center">
            <div className="seg" role="radiogroup" aria-label={t("home.qs.for")}>
              <label><input type="radio" name="seek" value="female" defaultChecked />{t("reg.bride")}</label>
              <label><input type="radio" name="seek" value="male" />{t("reg.groom")}</label>
            </div>
            <div className="grid grid-cols-2 gap-3 md:contents">
              <label className="grid">
                <span className="sr-only">{t("p.age")}</span>
                <select name="age" className="input" defaultValue="">
                  <option value="">{t("p.age")}: {t("browse.any")}</option>
                  {QS_RANGES.map(([a, b]) => <option key={a} value={`${a}-${b}`}>{t("p.age")} {a}–{b}</option>)}
                </select>
              </label>
              <label className="grid">
                <span className="sr-only">{t("browse.religion")}</span>
                <select name="religion" className="input" defaultValue="">
                  <option value="">{t("browse.religion")}: {t("browse.any")}</option>
                  {QS_RELIGIONS.map((r) => <option key={r} value={r}>{relLabel(t, r) ?? r}</option>)}
                </select>
              </label>
            </div>
            <button type="submit" className="btn btn-primary btn-lg w-full md:w-auto"><Search size={18} aria-hidden="true" />{t("home.qs.go")}</button>
          </form>
        </div>
      </section>

      <div className="container-page flex flex-wrap items-center justify-center gap-x-6 text-center">
        <Link href="/membership" className="inline-flex min-h-11 items-center text-sm text-muted underline decoration-gold/70 underline-offset-4 hover:text-brand-ink">
          {t("home.priceLine", { reg: rupees(pricePaise("registration")), from: rupees(pricePaise("silver")) })}
        </Link>
        {/* Families often pass on a PremSetu ID (PS10234) by phone or on a printed biodata. */}
        <details className="group">
          <summary className="inline-flex min-h-11 items-center cursor-pointer text-sm font-semibold text-rose-ink underline underline-offset-4 decoration-rose/40 list-none [&::-webkit-details-marker]:hidden">{t("ref.find")}</summary>
          <form action="/id" method="get" className="mt-1 mb-2 inline-flex gap-2">
            <label htmlFor="home-ref" className="sr-only">{t("ref.line")}</label>
            <input id="home-ref" name="q" className="input !min-h-11 !py-1.5 w-36 uppercase tracking-wide" placeholder={t("ref.ph")}
                   autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={14} required />
            <button type="submit" className="btn btn-secondary btn-sm min-h-11">{t("ref.go")}</button>
          </form>
        </details>
      </div>

      {/* Four promises, as one ribbon of words. */}
      <section className="mt-6 bg-action text-white" aria-label={t("home.promises")}>
        <ul className="container-page grid grid-cols-2 gap-x-6 gap-y-5 py-7 lg:flex lg:justify-between lg:py-8">
          {promises.map(({ Icon, label }) => (
            <li key={label} className="flex items-center gap-3 font-display text-lg leading-tight sm:text-2xl lg:text-xl xl:text-2xl">
              <Icon size={24} strokeWidth={1.7} aria-hidden="true" className="shrink-0 text-[#f6c878]" />{label}
            </li>
          ))}
        </ul>
      </section>

      <ExampleRishta s={pick(await getLang(), EXAMPLE_KEYS)} />

      {/* How it works: five pictures in arched windows. A row to swipe on phones, side by side on wide screens. */}
      <section className="pb-14 md:pb-20 grid gap-7" aria-labelledby="steps">
        <div className="container-page grid justify-items-center gap-4">
          <h2 id="steps" className="text-3xl sm:text-4xl font-semibold text-center">{t("home.how")}</h2>
        </div>
        <ol className="no-scrollbar flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-5 px-5 pt-1.5 pb-3 lg:mx-auto lg:w-full lg:max-w-[74rem] lg:grid lg:grid-cols-5 lg:gap-6 lg:overflow-visible">
          {steps.map((s, i) => (
            <li key={s.label} className="w-[min(58vw,14rem)] shrink-0 snap-start lg:w-auto">
              <Link href={`/how-it-works#step-${i + 1}`} className="group grid justify-items-center gap-3 text-center no-underline text-ink">
                <span className="arch block w-full transition group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-lift)]">
                  <Image src={`/art/scenes/step-${s.art}.webp`} alt="" width={600} height={720} sizes="(min-width: 1024px) 14rem, 58vw" className="block h-auto w-full" />
                </span>
                <span className="flex items-baseline gap-2">
                  <span className="font-display text-xl font-semibold text-saffron-ink">{i + 1}</span>
                  <span className="text-lg font-bold leading-tight">{s.label}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <p className="text-center">
          <Link href="/how-it-works" className="btn btn-quiet">{t("st.stepsCta")}<ArrowRight size={16} aria-hidden="true" /></Link>
        </p>
      </section>

      <KundaliTeaser t={t} href={viewer?.hasProfile ? "/me/kundali" : "/register"} babaReady={babaReady()} />

      {!viewer && (
        <ClosingPanel title={t("home.ctaTitle")}>
          <Link href="/register" className="btn btn-primary btn-lg">{t("home.ctaCreate")}<ArrowRight size={18} aria-hidden="true" /></Link>
        </ClosingPanel>
      )}
    </>
  );
}
