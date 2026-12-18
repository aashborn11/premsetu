import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BadgeCheck, Camera, Check, House, IdCard, PhoneCall, Plus, Search } from "lucide-react";
import { currentViewer } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { relLabel } from "@/lib/i18n-dict";
import { RELIGIONS } from "@/lib/fields";
import { HomeSteps } from "@/components/home-steps";
import { WhoSees } from "@/components/who-sees";

export const dynamic = "force-dynamic";

// Illustrations in public/art (drawn by scripts/demo-portraits.mjs; fictional people).
const HERO_ART = ["rohan", "aditi", "karan"] as const;
const QS_AGES = Array.from({ length: 63 }, (_, i) => 18 + i);
const QS_RELIGIONS = RELIGIONS.filter((r) => r !== "Other");
const STEP_LINKS = ["/register", "/verified", "/browse", "/safety", "/register"] as const;

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const [{ deleted }, viewer, t] = await Promise.all([searchParams, currentViewer(), getT()]);
  // Signed in with a profile: the app's home is "For you" (/me). The pitch is for visitors.
  if (viewer?.hasProfile) redirect("/me");

  const FAQ = ([1, 4, 5, 6] as const).map((n) => ({ q: t(`home.q${n}`), a: t(`home.a${n}`) }));
  const steps = ([1, 2, 3, 4, 5] as const).map((n, i) => ({ title: t(`st.s${n}t`), body: t(`st.s${n}b`), cta: t(`st.s${n}c`), href: STEP_LINKS[i]! }));
  const checks = [
    { icon: IdCard, title: t("st.v1t"), body: t("st.v1b") },
    { icon: Camera, title: t("st.v2t"), body: t("st.v2b") },
    { icon: PhoneCall, title: t("st.v3t"), body: t("st.v3b") },
    { icon: House, title: t("st.v4t"), body: t("st.v4b") },
  ];

  const primary = viewer ? (
    <>
      <Link href="/browse" className="btn btn-primary btn-lg">{t("home.ctaBrowse")}<ArrowRight size={18} aria-hidden="true" /></Link>
      <Link href="/me" className="btn btn-secondary btn-lg">{t("home.ctaMy")}</Link>
    </>
  ) : (
    <>
      <Link href="/register" className="btn btn-primary btn-lg">{t("home.ctaCreate")}<ArrowRight size={18} aria-hidden="true" /></Link>
      <Link href="/browse" className="btn btn-secondary btn-lg">{t("home.ctaLook")}</Link>
    </>
  );

  return (
    <>
      {deleted && (
        <div className="container-page pt-6">
          <p className="notice notice-ok" role="status">{t("home.deleted")}</p>
        </div>
      )}

      {/* Hero */}
      <section className="overflow-hidden border-b border-line/70 bg-glow">
        <div className="container-page grid gap-10 pt-10 pb-16 md:pt-16 md:pb-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="grid gap-5">
            <p className="font-display text-xl sm:text-2xl text-tagline" lang="hi">रिश्तों का प्रेम सेतु</p>
            <h1 className="text-[2.5rem] leading-[1.05] sm:text-6xl lg:text-[4rem] font-semibold text-brand-ink">{t("home.title")}</h1>
            <p className="text-lg sm:text-xl text-muted max-w-lg">{t("home.lead")}</p>
            <div className="grid sm:flex sm:flex-wrap gap-3">{primary}</div>
            <ul className="flex flex-wrap gap-2">
              {[t("home.point1"), t("home.point2"), t("home.point3")].map((x) => (
                <li key={x} className="badge badge-rose !py-1.5 !px-3 gap-1.5"><Check size={13} strokeWidth={3} aria-hidden="true" />{x}</li>
              ))}
            </ul>
          </div>

          {/* Decorative: a row of arched windows with illustrated people (art, not members' photos). */}
          <figure aria-hidden="true" className="relative w-full max-w-[28rem] mx-auto lg:max-w-[32rem] animate-rise [animation-delay:120ms]">
            <div className="grid grid-cols-3 items-end gap-3 sm:gap-4 px-2">
              {HERO_ART.map((a, i) => (
                <div
                  key={a}
                  className={`relative overflow-hidden rounded-t-full border-[5px] border-surface bg-sunken shadow-[var(--shadow-lift)] outline outline-1 outline-offset-4 outline-saffron/50 ${i === 1 ? "aspect-[3/5]" : "aspect-[3/4.3]"}`}
                >
                  <Image src={`/art/${a}.webp`} alt="" fill sizes="(min-width: 1024px) 11rem, 30vw" className="object-cover" priority={i === 1} />
                </div>
              ))}
            </div>
            <div className="relative -mt-1 grid place-items-center rounded-xl bg-surface border border-line px-4 py-3 shadow-[var(--shadow-lift)]">
              <Image src="/brand/emblem-288.webp" alt="" width={64} height={55} className="ps-mark-auto" />
            </div>
          </figure>
        </div>
      </section>

      {/* Quick search: a plain GET form to /browse, built from taps instead of dropdowns. */}
      {!viewer && (
        <section className="container-page relative z-10 -mt-10 md:-mt-14 mb-14" aria-labelledby="qs-h">
          <form action="/browse" method="get" className="card p-4 sm:p-6 shadow-[var(--shadow-lift)] grid gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 id="qs-h" className="text-xl sm:text-2xl font-semibold">{t("home.qs.title")}</h2>
              <span className="hidden sm:inline text-sm text-muted">{t("home.qs.hint")}</span>
            </div>
            <div className="grid gap-4 md:grid-cols-[1.1fr_1fr] md:items-end">
              <fieldset className="grid gap-1.5">
                <legend className="text-sm font-bold mb-1.5">{t("home.qs.for")}</legend>
                <div className="seg">
                  <label><input type="radio" name="seek" value="female" defaultChecked />{t("reg.bride")}</label>
                  <label><input type="radio" name="seek" value="male" />{t("reg.groom")}</label>
                </div>
              </fieldset>
              <div className="grid grid-cols-2 gap-3">
                <div className="field">
                  <label htmlFor="qs-min" className="text-sm font-bold">{t("browse.ageFrom")}</label>
                  <select id="qs-min" name="minAge" className="input" defaultValue={21}>
                    {QS_AGES.map((a) => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="qs-max" className="text-sm font-bold">{t("browse.ageTo")}</label>
                  <select id="qs-max" name="maxAge" className="input" defaultValue={35}>
                    {QS_AGES.map((a) => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <fieldset className="grid gap-1.5 min-w-0">
              <legend className="text-sm font-bold mb-1.5">{t("browse.religion")}</legend>
              <div className="flex flex-wrap gap-2">
                <label className="chip chip-sm"><input type="radio" name="religion" value="" defaultChecked />{t("browse.any")}</label>
                {QS_RELIGIONS.map((r) => (
                  <label key={r} className="chip chip-sm"><input type="radio" name="religion" value={r} />{relLabel(t, r) ?? r}</label>
                ))}
              </div>
            </fieldset>
            <button type="submit" className="btn btn-primary btn-lg w-full md:w-auto md:justify-self-end"><Search size={18} aria-hidden="true" />{t("home.qs.go")}</button>
          </form>
        </section>
      )}

      {/* How it works: tap through the five steps. */}
      <section className="container-page pb-16 md:pb-20 grid gap-6" aria-labelledby="steps">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="steps" className="text-3xl sm:text-4xl font-semibold">{t("home.how")}</h2>
          <Link href="/how-it-works" className="font-bold no-underline hover:underline inline-flex items-center gap-1">{t("st.stepsCta")}<ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <HomeSteps steps={steps} label={t("home.how")} />
      </section>

      {/* Setu Verified: four icon tiles; tap one for what it means. */}
      <section className="bg-surface border-y border-line" aria-labelledby="verified">
        <div className="container-page py-16 md:py-20 grid gap-8">
          <div className="grid gap-3 max-w-2xl">
            <p className="eyebrow inline-flex items-center gap-1.5"><BadgeCheck size={16} aria-hidden="true" />{t("st.verEyebrow")}</p>
            <h2 id="verified" className="text-3xl sm:text-4xl font-semibold">{t("st.verTitle")}</h2>
          </div>
          <ul className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            {checks.map((c) => (
              <li key={c.title}>
                <details className="group h-full rounded-[20px] border border-line bg-page p-4 sm:p-5 open:border-rose/50 open:bg-rose-soft/40 transition">
                  <summary className="list-none cursor-pointer grid gap-3 [&::-webkit-details-marker]:hidden">
                    <span className="flex items-start justify-between gap-2">
                      <span className="icon-tile" aria-hidden="true"><c.icon size={20} /></span>
                      <Plus size={18} aria-hidden="true" className="text-muted group-open:rotate-45 transition" />
                    </span>
                    <span className="font-bold leading-snug">{c.title}</span>
                  </summary>
                  <p className="mt-2 text-sm text-muted">{c.body}</p>
                </details>
              </li>
            ))}
          </ul>
          <p><Link href="/verified" className="font-bold no-underline hover:underline inline-flex items-center gap-1">{t("st.verCta")}<ArrowRight size={16} aria-hidden="true" /></Link></p>
        </div>
      </section>

      {/* Who sees what: a toggle instead of paragraphs. */}
      <section className="bg-plum text-white" aria-labelledby="privacy">
        <div className="container-page py-16 md:py-20 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div className="grid gap-3 content-start">
            <p className="eyebrow !text-[#f0c27a]">{t("home.privacyEyebrow")}</p>
            <h2 id="privacy" className="text-3xl sm:text-4xl font-semibold">{t("home.privacyTitle")}</h2>
            <p className="text-white/80 text-lg">{t("home.ws.lead")}</p>
            <p><Link href="/privacy" className="text-white font-bold no-underline hover:underline inline-flex items-center gap-1">{t("st.pvMore")}<ArrowRight size={16} aria-hidden="true" /></Link></p>
          </div>
          <WhoSees
            l={{
              title: t("home.privacyTitle"),
              roles: [t("home.ws.visitor"), t("home.ws.member"), t("home.ws.match")],
              rows: [t("home.ws.r1"), t("home.ws.r2"), t("home.ws.r3"), t("home.ws.r4")],
              shown: t("home.ws.shown"),
              hidden: t("home.ws.hidden"),
              photoNote: t("home.ws.photoNote"),
            }}
          />
        </div>
      </section>

      {/* Membership, without figures: the price lives on /membership. */}
      <section className="container-page py-16 md:py-20" aria-labelledby="price">
        <div className="rounded-[24px] border-2 border-rose bg-surface shadow-[var(--shadow-lift)] p-6 sm:p-8 grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div className="grid gap-4">
            <h2 id="price" className="text-2xl sm:text-3xl font-semibold">{t("st.memTitle")}</h2>
            <ul className="flex flex-wrap gap-2">
              {[t("home.m1"), t("home.m2"), t("home.m3"), t("home.m4")].map((x) => (
                <li key={x} className="badge badge-muted !py-1.5 !px-3 gap-1.5"><Check size={13} strokeWidth={3} className="text-rose" aria-hidden="true" />{x}</li>
              ))}
            </ul>
          </div>
          <Link href="/membership" className="btn btn-primary btn-lg">{t("home.priceCta")}</Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-narrow pb-16 md:pb-20 grid gap-5" aria-labelledby="faq">
        <h2 id="faq" className="text-3xl sm:text-4xl font-semibold text-center">{t("home.faq")}</h2>
        <div className="grid gap-2.5">
          {FAQ.map((f) => (
            <details key={f.q} className="group card px-5 py-4 open:shadow-[var(--shadow-lift)] transition-shadow">
              <summary className="cursor-pointer font-bold list-none flex justify-between items-center gap-4 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="grid place-items-center size-8 shrink-0 rounded-full bg-sunken text-ink group-open:rotate-45 group-open:bg-action group-open:text-white transition">+</span>
              </summary>
              <p className="mt-3 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing call to action */}
      {!viewer && (
        <section className="container-page pb-16 md:pb-20">
          <div className="rounded-[28px] bg-brand-deep text-white p-8 sm:p-12 grid gap-5 justify-items-start">
            <p className="font-display text-xl text-[#f0c27a]" lang="hi">रिश्तों का प्रेम सेतु</p>
            <h2 className="text-3xl sm:text-4xl font-semibold">{t("home.ctaTitle")}</h2>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className="btn btn-on-dark btn-lg">{t("home.ctaCreate")}<ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
