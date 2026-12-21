import Link from "next/link";
import { KundaliTeaser } from "@/components/kundali-teaser";
import { babaReady } from "@/lib/astro/baba";
import { redirect } from "next/navigation";
import { ArrowRight, BadgeCheck, Flower2, HeartHandshake, Lock, Search, UserPlus, Users, Heart } from "lucide-react";
import { currentViewer } from "@/lib/session";
import { getT, getLang } from "@/lib/i18n";
import { relLabel } from "@/lib/i18n-dict";
import { RELIGIONS } from "@/lib/fields";
import { Toran, Rangoli, Diya } from "@/components/festive";
import { HeroArt } from "@/components/hero-art";
import Image from "next/image";
import { pricePaise } from "@/lib/plans";
import { rupees } from "@/lib/fields";

export const dynamic = "force-dynamic";

// Illustrations in public/art (drawn by scripts/demo-portraits.mjs; fictional people, not members).
const QS_RANGES: [number, number][] = [[21, 25], [25, 30], [28, 33], [30, 35], [35, 45]];
const QS_RELIGIONS = RELIGIONS.filter((r) => r !== "Other");

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const [{ deleted }, viewer, t] = await Promise.all([searchParams, currentViewer(), getT()]);
  // Signed in with a profile: the app's home is "For you" (/me). The pitch is for visitors.
  if (viewer?.hasProfile) redirect("/me");

  const promises = [
    { icon: BadgeCheck, label: t("home.p1"), tone: "bg-marigold-soft text-saffron-ink", ring: "border-saffron/70" },
    { icon: Lock, label: t("home.p2"), tone: "bg-rose-soft text-rose", ring: "border-rose/40" },
    { icon: Users, label: t("home.p3"), tone: "bg-leaf-soft text-ok", ring: "border-leaf/50" },
    { icon: Flower2, label: t("home.p4"), tone: "bg-sunken text-rose-ink", ring: "border-gold" },
  ];
  const steps = [
    { icon: UserPlus, label: t("st.s1t") },
    { icon: BadgeCheck, label: t("st.s2t") },
    { icon: Heart, label: t("st.s3t") },
    { icon: Users, label: t("st.s4t") },
    { icon: HeartHandshake, label: t("st.s5t") },
  ];

  return (
    <>
      {deleted && (
        <div className="container-page pt-6">
          <p className="notice notice-ok" role="status">{t("home.deleted")}</p>
        </div>
      )}

      {/* Hero: the tagline, two families joined by a bridge, and the search right there. */}
      <section className="relative overflow-hidden bg-glow">
        <Toran id="hero-toran" tall className="opacity-90" />
        <div className="container-page relative grid gap-8 pt-6 pb-10 md:pt-10 md:pb-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div className="grid gap-4 sm:gap-5 justify-items-start">
            <p className="font-display text-xl sm:text-2xl text-tagline" lang="hi">रिश्तों का प्रेम सेतु</p>
            <h1 className="text-[2.6rem] leading-[1.04] sm:text-6xl lg:text-[4.2rem] font-semibold text-brand-ink">{t("home.title")}</h1>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/register" className="btn btn-primary btn-lg">{t("home.ctaCreate")}<ArrowRight size={18} aria-hidden="true" /></Link>
              <Link href="/browse" className="btn btn-secondary btn-lg">{t("home.ctaLook")}</Link>
            </div>
            <Link href="/membership" className="text-sm text-muted underline decoration-gold/70 underline-offset-4 hover:text-brand-ink">
              {t("home.priceLine", { reg: rupees(pricePaise("registration")), from: rupees(pricePaise("silver")) })}
            </Link>
          </div>
          <HeroArt />
        </div>

        {/* One search bar: who, age, faith, go. A plain GET form to /browse. */}
        <div className="container-page relative pb-6 md:pb-8">
          <form action="/browse" method="get" aria-label={t("home.qs.title")}
            className="grid gap-3 rounded-[24px] border border-gold/60 bg-surface/95 p-3 sm:p-4 shadow-[var(--shadow-lift)] md:grid-cols-[1.25fr_1fr_1fr_auto] md:items-center">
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
          {/* Families often pass on a PremSetu ID (PS10234) by phone or on a printed biodata. */}
          <details className="mt-3 text-center group">
            <summary className="inline-flex min-h-11 items-center cursor-pointer text-sm font-semibold text-rose-ink underline underline-offset-4 decoration-rose/40 list-none [&::-webkit-details-marker]:hidden">{t("ref.find")}</summary>
            <form action="/id" method="get" className="mt-2 inline-flex gap-2">
              <label htmlFor="home-ref" className="sr-only">{t("ref.line")}</label>
              <input id="home-ref" name="q" className="input !min-h-11 !py-1.5 w-36 uppercase tracking-wide" placeholder={t("ref.ph")}
                     autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={14} required />
              <button type="submit" className="btn btn-secondary btn-sm min-h-11">{t("ref.go")}</button>
            </form>
          </details>
        </div>
      </section>

      {/* Four promises: an icon and a few words each. */}
      <section className="container-page pt-8 pb-10 md:pt-10 md:pb-12" aria-label={t("home.promises")}>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8">
          {promises.map((p) => (
            <li key={p.label} className="grid justify-items-center gap-3 text-center">
              <span className={`relative grid place-items-center size-24 sm:size-28 rounded-full ${p.tone}`} aria-hidden="true">
                <span className={`absolute inset-2 rounded-full border-2 border-dashed ${p.ring}`} />
                <p.icon size={36} strokeWidth={1.6} />
              </span>
              <span className="font-display text-lg sm:text-xl font-semibold leading-snug max-w-[12rem]">{p.label}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Every community: a row of illustrated faces (art, not members). */}
      <section className="container-page pb-12 md:pb-16 grid justify-items-center gap-4" aria-label={t("home.p4")}>
        <div aria-hidden="true" className="flex -space-x-4 sm:-space-x-5">
          {["rohan", "sneha", "karan", "aditi", "joseph", "arjun"].map((a, i) => (
            <span key={a} className={`relative size-[min(4rem,15vw)] sm:size-20 overflow-hidden rounded-full border-4 border-surface shadow-[var(--shadow-card)] ${i % 2 ? "translate-y-2" : ""}`}>
              <Image src={`/art/${a}.webp`} alt="" fill sizes="5rem" className="object-cover object-top scale-125 origin-top" />
            </span>
          ))}
        </div>
      </section>

      <KundaliTeaser t={t} lang={await getLang()} href={viewer?.hasProfile ? "/me/kundali" : "/register"} babaSoon={!babaReady()} />

      <Rangoli />

      {/* How it works: five steps on a garland. */}
      <section className="container-page py-12 md:py-16 grid gap-8" aria-labelledby="steps">
        <h2 id="steps" className="text-3xl sm:text-4xl font-semibold text-center">{t("home.how")}</h2>
        <ol className="relative grid grid-cols-5 gap-1 sm:gap-4">
          <span aria-hidden="true" className="absolute left-[10%] right-[10%] top-7 sm:top-9 border-t-2 border-dotted border-saffron" />
          {steps.map((s, i) => (
            <li key={s.label} className="relative">
              <Link href={`/how-it-works#step-${i + 1}`} className="group grid justify-items-center gap-2 text-center no-underline text-ink">
                <span className="grid place-items-center size-14 sm:size-18 rounded-full bg-surface border-2 border-gold text-rose shadow-[var(--shadow-card)] transition group-hover:bg-action group-hover:border-action group-hover:text-white group-hover:-translate-y-0.5" aria-hidden="true">
                  <s.icon size={24} strokeWidth={1.8} />
                </span>
                <span className="text-xs font-bold text-saffron-ink">{i + 1}</span>
                <span className="text-sm sm:text-lg font-semibold leading-tight">{s.label}</span>
              </Link>
            </li>
          ))}
        </ol>
        <p className="text-center">
          <Link href="/how-it-works" className="btn btn-quiet">{t("st.stepsCta")}<ArrowRight size={16} aria-hidden="true" /></Link>
        </p>
      </section>

      {/* Closing: a sandalwood panel under a toran. */}
      {!viewer && (
        <section className="container-page pb-16 md:pb-20">
          <div className="relative overflow-hidden rounded-[28px] bg-sand text-sand-ink border border-gold/60">
            <div className="grid gap-4 justify-items-center text-center px-6 py-10 sm:py-12">
              <span className="flex items-end gap-6"><Diya size={30} /><Diya size={40} /><Diya size={30} /></span>
              <p className="font-display text-xl text-tagline" lang="hi">रिश्तों का प्रेम सेतु</p>
              <h2 className="text-3xl sm:text-4xl font-semibold max-w-xl">{t("home.ctaTitle")}</h2>
              <Link href="/register" className="btn btn-primary btn-lg">{t("home.ctaCreate")}<ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
