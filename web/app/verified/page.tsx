import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { PageHero } from "@/components/page-hero";
import { currentViewer } from "@/lib/session";
import { FinalCta, PrivacySection, VerifiedSection } from "@/components/story";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("nav.why"), description: t("st.whyLead") };
}

export default async function VerifiedPage() {
  const t = await getT();
  const signedIn = !!(await currentViewer());
  return (
    <>
      <PageHero eyebrow={t("nav.why")} title={t("st.verTitle")} art="checked" />
      <VerifiedSection t={t} />
      <PrivacySection t={t} title={t("st.privacyTitle")} />
      <FinalCta t={t} signedIn={signedIn} />
    </>
  );
}
