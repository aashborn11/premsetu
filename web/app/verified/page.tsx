import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { PageHero } from "@/components/page-hero";
import { currentViewer } from "@/lib/session";
import { FinalCta, MeetSection, PrivacySection, ProblemSection, VerifiedSection } from "@/components/story";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("nav.why"), description: t("st.whyLead") };
}

export default async function VerifiedPage() {
  const t = await getT();
  const signedIn = !!(await currentViewer());
  return (
    <>
      <PageHero eyebrow={t("nav.why")} title={t("st.whyTitle")} art="checked" />
      <ProblemSection t={t} />
      <VerifiedSection t={t} more={false} />
      <MeetSection t={t} />
      <PrivacySection t={t} title={t("st.privacyTitle")} />
      <div className="pt-16 md:pt-20" />
      <FinalCta t={t} signedIn={signedIn} />
    </>
  );
}
