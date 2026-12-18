import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Check, Search } from "lucide-react";
import { currentViewer } from "@/lib/session";
import { FinalCta, MeetSection, PrivacySection, ProblemSection, StepsSection, VerifiedSection } from "@/components/story";
import { getT } from "@/lib/i18n";
import { relLabel } from "@/lib/i18n-dict";
import { RELIGIONS } from "@/lib/fields";

export const dynamic = "force-dynamic";

// Illustrations in public/art (drawn by scripts/demo-portraits.mjs; fictional people).
const HERO_ART = ["sana", "aditi", "karan"] as const;

const QS_AGES = Array.from({ length: 63 }, (_, i) => 18 + i);

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const [{ deleted }, viewer, t] = await Promise.all([searchParams, currentViewer(), getT()]);
  // Signed in with a profile: the app's home is "For you" (/me), as in any app once you're in. The pitch is for visitors.
  if (viewer?.hasProfile) redirect("/me");
  const FAQ = ([1, 2, 3, 4, 5, 6] as const).map((n) => ({ q: t(`home.q${n}`), a: t(`home.a${n}`) }));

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
      <section className="overflow-hidden border-b border-line/70">
        <div className="container-page grid gap-12 pt-12 pb-16 md:pt-20 md:pb-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="grid gap-6">
            <p className="eyebrow">{t("home.eyebrow")}</p>
            <h1 className="text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-[4.1rem] font-semibold">
              {t("home.title")}
            </h1>
            <p className="text-lg sm:text-xl text-muted max-w-xl">{t("home.lead")}</p>
            <div className="grid sm:flex sm:flex-wrap gap-3">{primary}</div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
              {[t("home.point1"), t("home.point2"), t("home.point3")].map((x) => (
                <li key={x} className="flex gap-1.5 items-center">
                  <span className="grid place-items-center size-5 rounded-full bg-ok-soft text-ok" aria-hidden="true"><Check size={13} strokeWidth={3} /></span>
                  {x}
                </li>
              ))}
            </ul>
          </div>

          {/* Decorative: a row of jharokha windows with illustrated people (art, not members' photos). */}
          <figure aria-hidden="true" className="relative w-full max-w-[30rem] mx-auto lg:max-w-[34rem] animate-rise [animation-delay:120ms]">
            <div className="grid grid-cols-3 items-end gap-3 sm:gap-4 px-2">
              {HERO_ART.map((a, i) => (
                <div
                  key={a}
                  className={`relative overflow-hidden rounded-t-full border-[5px] border-surface bg-sunken shadow-[var(--shadow-lift)] outline outline-1 outline-offset-4 outline-[#c9a24a]/45 ${i === 1 ? "aspect-[3/5]" : "aspect-[3/4.3]"}`}
                >
                  <Image src={`/art/${a}.webp`} alt="" fill sizes="(min-width: 1024px) 11rem, 30vw" className="object-cover" priority={i === 1} />
                </div>
              ))}
            </div>
            <div className="relative -mt-1 rounded-xl bg-sand px-4 py-3 text-center shadow-[inset_0_2px_0_rgb(255_255_255/0.35)]">
              <p className="font-display text-lg sm:text-xl text-sand-muted" lang="hi">रिश्तों का प्रेम सेतु</p>
            </div>
          </figure>
        </div>
      </section>

      {/* Quick search for visitors, the first thing on most matrimony home pages: a plain GET form to /browse. */}
      {!viewer && (
        <section className="container-page relative z-10 -mt-10 md:-mt-14 mb-10" aria-labelledby="qs-h">
          <form action="/browse" method="get" className="card p-4 sm:p-5 shadow-[var(--shadow-lift)] grid gap-3 sm:gap-4 grid-cols-2 md:grid-cols-[1.2fr_1fr_1fr_1.2fr_auto] items-end">
            <h2 id="qs-h" className="sr-only">{t("home.qs.title")}</h2>
            <div className="field col-span-2 md:col-span-1">
              <label htmlFor="qs-seek">{t("home.qs.for")}</label>
              <select id="qs-seek" name="seek" className="input" defaultValue="female">
                <option value="female">{t("reg.bride")}</option>
                <option value="male">{t("reg.groom")}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="qs-min">{t("browse.ageFrom")}</label>
              <select id="qs-min" name="minAge" className="input" defaultValue={21}>
                {QS_AGES.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="qs-max">{t("browse.ageTo")}</label>
              <select id="qs-max" name="maxAge" className="input" defaultValue={35}>
                {QS_AGES.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className="field col-span-2 md:col-span-1">
              <label htmlFor="qs-rel">{t("browse.religion")}</label>
              <select id="qs-rel" name="religion" className="input" defaultValue="">
                <option value="">{t("browse.any")}</option>
                {RELIGIONS.map((r) => <option key={r} value={r}>{relLabel(t, r) ?? r}</option>)}
              </select>
            </div>
            <button type="submit" className="btn btn-primary col-span-2 md:col-span-1"><Search size={18} aria-hidden="true" />{t("home.qs.go")}</button>
          </form>
        </section>
      )}

      <ProblemSection t={t} />
      <VerifiedSection t={t} />
      <StepsSection t={t} title={t("home.how")} />
      <PrivacySection t={t} title={t("home.privacyTitle")} lead={t("home.privacyLead")} />
      <MeetSection t={t} />

      {/* Membership, without figures: the price lives on /membership. */}
      <section className="container-page pb-16 md:pb-20 grid gap-10 lg:grid-cols-2 lg:items-center" aria-labelledby="price">
        <div className="grid gap-4 content-start">
          <h2 id="price" className="text-3xl sm:text-4xl font-semibold">{t("st.memTitle")}</h2>
          <p className="text-muted text-lg">{t("st.memBody")}</p>
        </div>
        <div className="rounded-[24px] border-2 border-rose bg-surface shadow-[var(--shadow-lift)] p-7 sm:p-8 grid gap-5">
          <ul className="grid gap-3">
            {[t("home.m1"), t("home.m2"), t("home.m3"), t("home.m4")].map((x) => (
              <li key={x} className="flex gap-3 items-center font-medium">
                <span className="grid place-items-center size-6 rounded-full bg-rose-soft text-rose" aria-hidden="true"><Check size={14} strokeWidth={3} /></span>
                {x}
              </li>
            ))}
          </ul>
          <Link href="/membership" className="btn btn-primary btn-lg w-full">{t("home.priceCta")}</Link>
        </div>
      </section>

      {/* Referrals and stories (shared only with permission). */}
      <section className="container-page pb-16 md:pb-20" aria-labelledby="story">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center border-y border-line py-8">
          <div className="grid gap-2 max-w-2xl">
            <h2 id="story" className="text-2xl sm:text-3xl font-semibold">{t("st.storyT")}</h2>
            <p className="text-muted">{t("st.storyB")}</p>
          </div>
          <Link href="/contact" className="btn btn-secondary justify-self-start">{t("st.storyCta")}<ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-narrow pb-16 md:pb-20 grid gap-6" aria-labelledby="faq">
        <h2 id="faq" className="text-3xl sm:text-4xl font-semibold text-center">{t("home.faq")}</h2>
        <div className="grid gap-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group card px-5 py-4 open:shadow-[var(--shadow-lift)] transition-shadow">
              <summary className="cursor-pointer font-bold list-none flex justify-between items-center gap-4 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="grid place-items-center size-8 shrink-0 rounded-full bg-sunken text-ink group-open:rotate-45 group-open:bg-rose group-open:text-white transition">+</span>
              </summary>
              <p className="mt-3 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing call to action */}
      {!viewer && <FinalCta t={t} title={t("home.ctaTitle")} body={t("home.ctaBody")} />}
    </>
  );
}
