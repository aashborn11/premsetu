import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { PageHero } from "@/components/page-hero";
import { currentViewer } from "@/lib/session";
import { FinalCta, MeetSection, RegisterWays, StepsSection } from "@/components/story";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("nav.how"), description: t("st.stepsLead") };
}

export default async function HowItWorksPage() {
  const t = await getT();
  const signedIn = !!(await currentViewer());
  return (
    <>
      <PageHero eyebrow={t("nav.how")} title={t("st.howTitle")} art="families" />
      <div className="container-page py-12 md:py-16 grid gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-14 items-start">
        <StepsSection t={t} title={t("st.five")} signedIn={signedIn} />
        <RegisterWays t={t} />
      </div>
      <MeetSection t={t} />
      <FinalCta t={t} signedIn={signedIn} />
    </>
  );
}
