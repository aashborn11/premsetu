import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { PageHero } from "@/components/page-hero";
import { currentViewer } from "@/lib/session";
import { rupees } from "@/lib/fields";
import { pricePaise } from "@/lib/plans";
import { FinalCta, RegisterWays, StepsSection } from "@/components/story";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("nav.how"), description: t("st.stepsLead") };
}

export default async function HowItWorksPage() {
  const t = await getT();
  const signedIn = !!(await currentViewer());
  return (
    <>
      <PageHero title={t("st.howTitle")} lead={t("st.stepsLead")} />
      <StepsSection t={t} signedIn={signedIn} />
      <RegisterWays t={t} />
      {/* The questions families ask before they sign up, answered in the open. */}
      <section className="container-page py-12 md:py-16 grid gap-8" aria-labelledby="faq-h">
        <h2 id="faq-h" className="text-3xl sm:text-4xl">{t("home.faq")}</h2>
        <dl className="grid gap-x-14 gap-y-7 md:grid-cols-2">
          {([1, 2, 3, 6, 4, 5] as const).map((n) => (
            <div key={n} className="grid gap-1.5 content-start border-t border-line-strong pt-4">
              <dt className="text-xl font-bold leading-snug">{t(`home.q${n}`)}</dt>
              <dd className="max-w-[52ch] text-muted">{t(`home.a${n}`, { reg: rupees(pricePaise("registration")), plan: rupees(pricePaise("silver")) })}</dd>
            </div>
          ))}
        </dl>
      </section>
      <FinalCta t={t} signedIn={signedIn} />
    </>
  );
}
