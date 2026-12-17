import Link from "next/link";
import { Check } from "lucide-react";
import { browse } from "@/lib/data";
import { currentViewer } from "@/lib/session";
import { ProfileCard } from "@/components/profile-card";
import { PremSetuMark } from "@/components/logo";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const [{ deleted }, viewer, t] = await Promise.all([searchParams, currentViewer(), getT()]);
  const STEPS = ([1, 2, 3] as const).map((n) => ({ title: t(`home.step${n}t`), body: t(`home.step${n}b`) }));
  const FAQ = ([1, 2, 3, 4, 5, 6] as const).map((n) => ({ q: t(`home.q${n}`), a: t(`home.a${n}`) }));
  const { cards, total } = await browse(viewer, { minAge: 18, maxAge: 80, page: 1 });

  return (
    <>
      {deleted && (
        <div className="container-page pt-6">
          <p className="notice notice-ok" role="status">{t("home.deleted")}</p>
        </div>
      )}

      <section className="container-page grid gap-10 py-14 md:py-20 md:grid-cols-[1.15fr_0.85fr] md:items-center">
        <div className="grid gap-6">
          <h1 className="font-display text-4xl md:text-[3.25rem] font-semibold">
            {t("home.title")}
          </h1>
          <p className="text-lg text-muted max-w-xl">
            {t("home.lead")}
          </p>
          <div className="flex flex-wrap gap-3">
            {viewer ? (
              <>
                <Link href="/browse" className="btn btn-primary">{t("home.ctaBrowse")}</Link>
                <Link href="/me" className="btn btn-secondary">{t("home.ctaMy")}</Link>
              </>
            ) : (
              <>
                <Link href="/register" className="btn btn-primary">{t("home.ctaCreate")}</Link>
                <Link href="/browse" className="btn btn-secondary">{t("home.ctaLook")}</Link>
              </>
            )}
          </div>
          <ul className="grid gap-2 sm:grid-cols-3 text-sm font-medium">
            {[t("home.point1"), t("home.point2"), t("home.point3")].map((x) => (
              <li key={x} className="flex gap-2 items-start">
                <Check size={18} className="text-ok shrink-0 mt-0.5" aria-hidden="true" />
                {x}
              </li>
            ))}
          </ul>
        </div>
        <div className="hidden md:grid place-items-center">
          <div className="card w-full max-w-sm p-8 grid gap-4 justify-items-center text-center">
            <PremSetuMark size={96} />
            <p className="font-display text-2xl" lang="hi">रिश्ता नहीं, जीवन का सेतु</p>
            <p className="text-muted">{t("home.tagline")}</p>
          </div>
        </div>
      </section>

      {cards.length > 0 && (
        <section className="container-page py-10 grid gap-6" aria-labelledby="recent">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="recent" className="text-2xl font-semibold">{t("home.people")}</h2>
              <p className="text-muted">{total} {total === 1 ? t("home.approved1") : t("home.approvedN")}{viewer?.seeking ? t("home.youCanSee") : ""}.</p>
            </div>
            <Link href="/browse" className="btn btn-secondary">{t("home.seeAll")}</Link>
          </div>
          <ul className="grid gap-3 sm:gap-5 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {cards.slice(0, 6).map((c) => <ProfileCard key={c.id} card={c} isMember={!!viewer?.isMember} />)}
          </ul>
        </section>
      )}

      <section className="bg-surface border-y border-line mt-10" aria-labelledby="how">
        <div className="container-page py-14 grid gap-8">
          <h2 id="how" className="text-2xl font-semibold">{t("home.how")}</h2>
          <ol className="grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="grid gap-2 content-start">
                <span className="grid place-items-center size-9 rounded-full bg-rose-soft text-rose-ink font-bold" aria-hidden="true">{i + 1}</span>
                <h3 className="font-semibold text-lg">{s.title}</h3>
                <p className="text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page py-14 grid gap-8 md:grid-cols-2" aria-labelledby="price">
        <div className="grid gap-3 content-start">
          <h2 id="price" className="text-2xl font-semibold">{t("home.priceTitle")}</h2>
          <p className="text-muted">{t("home.priceBody")}</p>
          <Link href="/membership" className="btn btn-primary justify-self-start">{t("home.priceCta")}</Link>
        </div>
        <div className="card p-6 grid gap-4">
          <p><span className="text-4xl font-bold">₹499</span> <span className="text-muted">{t("home.once")}</span></p>
          <ul className="grid gap-2">
            {[t("home.m1"), t("home.m2"), t("home.m3"), t("home.m4")].map((x) => (
              <li key={x} className="flex gap-2"><Check size={18} className="text-ok mt-0.5 shrink-0" aria-hidden="true" />{x}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-narrow pb-16 grid gap-4" aria-labelledby="faq">
        <h2 id="faq" className="text-2xl font-semibold">{t("home.faq")}</h2>
        <div className="card divide-y divide-line">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="cursor-pointer font-semibold list-none flex justify-between gap-4 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="text-muted group-open:rotate-45 transition-transform">+</span>
              </summary>
              <p className="mt-2 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
