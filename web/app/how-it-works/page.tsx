import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { PageHero } from "@/components/page-hero";
import { currentViewer } from "@/lib/session";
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
      <FinalCta t={t} signedIn={signedIn} />
    </>
  );
}
