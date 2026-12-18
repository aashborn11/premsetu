import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BadgeCheck, Check, EyeOff, HeartHandshake, ImageIcon, PhoneOff, Search, ShieldBan, Sparkles, UserPlus } from "lucide-react";
import { browse, savedIds } from "@/lib/data";
import { currentViewer } from "@/lib/session";
import { ProfileCard } from "@/components/profile-card";
import { Portrait } from "@/components/portrait";
import { PremSetuMark } from "@/components/logo";
import { getT } from "@/lib/i18n";
import { relLabel } from "@/lib/i18n-dict";
import { RELIGIONS } from "@/lib/fields";

export const dynamic = "force-dynamic";

const QS_AGES = Array.from({ length: 63 }, (_, i) => 18 + i);

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const [{ deleted }, viewer, t] = await Promise.all([searchParams, currentViewer(), getT()]);
  // Signed in with a profile: the app's home is "For you" (/me), as in any app once you're in. The pitch is for visitors.
  if (viewer?.hasProfile) redirect("/me");
  const STEPS = [
    { icon: UserPlus, title: t("home.step1t"), body: t("home.step1b") },
    { icon: BadgeCheck, title: t("home.step2t"), body: t("home.step2b") },
    { icon: HeartHandshake, title: t("home.step3t"), body: t("home.step3b") },
  ];
  const PRIVACY = [
    { icon: PhoneOff, title: t("home.pv1t"), body: t("home.pv1b") },
    { icon: ImageIcon, title: t("home.pv2t"), body: t("home.pv2b") },
    { icon: ShieldBan, title: t("home.pv3t"), body: t("home.pv3b") },
  ];
  const STATS = ([1, 2, 3, 4] as const).map((n) => ({ big: t(`home.stat${n}`), small: t(`home.stat${n}b`) }));
  const FAQ = ([1, 2, 3, 4, 5, 6] as const).map((n) => ({ q: t(`home.q${n}`), a: t(`home.a${n}`) }));
  const { cards, total } = await browse(viewer, { minAge: 18, maxAge: 80, page: 1 });
  const fan = cards.slice(0, 3);
  const saved = viewer?.seeking ? await savedIds(viewer.id) : null;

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
      <section className="bg-glow overflow-hidden">
        <div className="container-page grid gap-12 pt-12 pb-16 md:pt-20 md:pb-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="grid gap-6 animate-rise">
            <p className="badge badge-rose justify-self-start text-sm py-1 px-3">
              <Sparkles size={14} aria-hidden="true" />{t("home.eyebrow")}
            </p>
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

          {cards.length >= 4 && (
            <div className="flex items-center gap-3 sm:hidden -mt-4">
              <div className="flex -space-x-3" aria-hidden="true">
                {cards.slice(0, 5).map((c) => (
                  <Portrait key={c.id} id={c.id} name={c.name} className="relative size-11 rounded-full ring-2 ring-surface" textSize="text-sm" />
                ))}
              </div>
              <p className="text-sm font-semibold">{total} {total === 1 ? t("home.approved1") : t("home.approvedN")}</p>
            </div>
          )}

          {/* Decorative: three approved people, fanned like a hand of cards. The real list is below. */}
          <div aria-hidden="true" className="relative h-[26rem] sm:h-[30rem] hidden sm:block">
            {fan.length === 3 ? (
              <>
                {fan.map((c, i) => (
                  <div
                    key={c.id}
                    className="absolute top-1/2 left-1/2 w-56 sm:w-64 card p-2 shadow-[var(--shadow-lift)]"
                    style={{
                      transform: `translate(-50%, -50%) translateX(${(i - 1) * 9.5}rem) rotate(${(i - 1) * 7}deg) translateY(${i === 1 ? -1.2 : 0.8}rem)`,
                      zIndex: i === 1 ? 2 : 1,
                    }}
                  >
                    <Portrait id={c.id} name={c.name} className="relative aspect-[4/5] rounded-[14px]" textSize="text-6xl" />
                    <div className="px-2 pt-3 pb-1.5">
                      <p className="font-bold flex items-center gap-1">{c.name}, {c.age}<BadgeCheck size={16} className="text-rose" /></p>
                      <p className="text-sm text-muted truncate">{[c.city, relLabel(t, c.religion)].filter(Boolean).join(" · ")}</p>
                    </div>
                  </div>
                ))}
                <span className="badge badge-glass absolute left-[4%] top-[12%] z-10 text-sm px-3 py-2 animate-float">
                  <HeartHandshake size={16} className="text-rose" />{t("home.chipAccepted")}
                </span>
                <span className="badge badge-glass absolute right-[2%] bottom-[10%] z-10 text-sm px-3 py-2 animate-float [animation-delay:-3s]">
                  <BadgeCheck size={16} className="text-ok" />{t("home.chipChecked")}
                </span>
              </>
            ) : (
              <div className="grid h-full place-items-center">
                <div className="card p-10 grid gap-4 justify-items-center text-center">
                  <PremSetuMark size={110} />
                  <p className="font-display text-2xl" lang="hi">रिश्ता नहीं, जीवन का सेतु</p>
                  <p className="text-muted">{t("home.tagline")}</p>
                </div>
              </div>
            )}
          </div>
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

      {/* Facts strip */}
      <section className="border-y border-line bg-surface">
        <dl className="container-page grid grid-cols-2 lg:grid-cols-4 gap-6 py-8">
          {STATS.map((s) => (
            <div key={s.small} className="grid gap-0.5">
              <dt className="order-2 text-sm text-muted">{s.small}</dt>
              <dd className="order-1 font-display text-3xl sm:text-4xl font-semibold text-brand w-fit">{s.big}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* People */}
      {cards.length > 0 && (
        <section className="container-page py-16 md:py-20 grid gap-8" aria-labelledby="recent">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="grid gap-2">
              <h2 id="recent" className="text-3xl sm:text-4xl font-semibold">{t("home.people")}</h2>
              <p className="text-muted">
                {t("home.peopleLead")} {total} {total === 1 ? t("home.approved1") : t("home.approvedN")}{viewer?.seeking ? t("home.youCanSee") : ""}.
              </p>
            </div>
            <Link href="/browse" className="btn btn-secondary">{t("home.seeAll")}<ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          {/* Phones: one swipeable row (the next section stays close); wider screens: the grid. */}
          <ul className="snap-row -mx-5 px-5 scroll-px-5 pb-1 [grid-auto-columns:11.5rem] sm:grid sm:grid-flow-row sm:mx-0 sm:px-0 sm:overflow-visible gap-3 sm:gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {cards.slice(0, 8).map((c, i) => <ProfileCard key={c.id} card={c} isMember={!!viewer?.isMember} priority={i < 4} saved={saved ? saved.has(c.id) : undefined} />)}
          </ul>
        </section>
      )}

      {/* How it works */}
      <section className="bg-surface border-y border-line" aria-labelledby="how">
        <div className="container-page py-16 md:py-20 grid gap-10">
          <h2 id="how" className="text-3xl sm:text-4xl font-semibold">{t("home.how")}</h2>
          {/* Phones: a connected stepper (icon, line, text). Tablet and up: three cards. */}
          <ol className="grid md:gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 gap-y-1 content-start pb-8 last:pb-0
                not-last:before:absolute not-last:before:left-6 not-last:before:top-[3.75rem] not-last:before:bottom-2 not-last:before:w-0.5 not-last:before:-translate-x-1/2 not-last:before:rounded-full not-last:before:bg-rose-soft
                md:grid-cols-1 md:gap-3 md:rounded-[20px] md:bg-page md:border md:border-line md:p-6 md:last:pb-6 md:before:hidden">
                <span className="hidden md:block absolute top-5 right-6 font-display text-5xl font-semibold text-line-strong/70" aria-hidden="true">{i + 1}</span>
                <span className="icon-tile size-12 rounded-2xl row-span-2 md:row-span-1"><s.icon size={22} aria-hidden="true" /></span>
                <h3 className="font-bold text-lg self-center md:self-auto"><span className="md:hidden text-rose-ink">{i + 1}. </span>{s.title}</h3>
                <p className="text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Privacy */}
      <section className="bg-plum text-white" aria-labelledby="privacy">
        <div className="container-page py-16 md:py-20 grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div className="grid gap-4 content-start">
            <p className="eyebrow !text-[#ffb3c9]">{t("home.privacyEyebrow")}</p>
            <h2 id="privacy" className="text-3xl sm:text-4xl font-semibold">{t("home.privacyTitle")}</h2>
            <p className="text-white/80 text-lg">{t("home.privacyLead")}</p>
          </div>
          <ul className="grid gap-4">
            {PRIVACY.map((p) => (
              <li key={p.title} className="flex gap-4 rounded-[20px] bg-white/[0.06] border border-white/10 p-5">
                <span className="grid place-items-center size-11 shrink-0 rounded-2xl bg-brand text-white" aria-hidden="true"><p.icon size={20} /></span>
                <div className="grid gap-1">
                  <h3 className="font-bold">{p.title}</h3>
                  <p className="text-white/75">{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Price */}
      <section className="container-page py-16 md:py-20 grid gap-10 lg:grid-cols-2 lg:items-center" aria-labelledby="price">
        <div className="grid gap-4 content-start">
          <h2 id="price" className="text-3xl sm:text-4xl font-semibold">{t("home.priceTitle")}</h2>
          <p className="text-muted text-lg">{t("home.priceBody")}</p>
          <div className="flex items-center gap-3 rounded-[16px] border border-line bg-surface px-4 py-3 justify-self-start">
            <EyeOff size={18} className="text-muted" aria-hidden="true" />
            <p><span className="font-bold">{t("home.free")}:</span> <span className="text-muted">{t("home.freeB")}</span></p>
          </div>
        </div>
        <div className="rounded-[24px] p-[2px] bg-brand shadow-[var(--shadow-glow)]">
          <div className="rounded-[22px] bg-surface p-7 sm:p-8 grid gap-5">
            <p className="flex items-baseline gap-2">
              <span className="font-display text-6xl font-semibold">₹499</span>
              <span className="text-muted font-semibold">{t("home.once")}</span>
            </p>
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
      {!viewer && (
        <section className="container-page pb-16 md:pb-20">
          <div className="relative overflow-hidden rounded-[28px] bg-brand-deep text-white px-6 py-12 sm:px-12 sm:py-16 grid gap-5 justify-items-start">
            <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute -right-16 -top-16 w-[26rem] opacity-15" fill="none" stroke="#fff" strokeWidth="1.2">
              {[20, 40, 60, 80, 98].map((r) => <circle key={r} cx="100" cy="100" r={r} />)}
            </svg>
            <h2 className="relative text-3xl sm:text-5xl font-semibold max-w-2xl">{t("home.ctaTitle")}</h2>
            <p className="relative text-white/90 text-lg max-w-xl">{t("home.ctaBody")}</p>
            <Link href="/register" className="relative btn btn-on-dark btn-lg">{t("home.ctaCreate")}<ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
        </section>
      )}
    </>
  );
}
