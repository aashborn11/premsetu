import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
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
      <div className="bg-glow">
        <div className="container-page pt-12 md:pt-16 grid gap-3 [&>*]:max-w-3xl">
          <p className="eyebrow">{t("nav.why")}</p>
          <h1 className="text-4xl md:text-5xl font-semibold">{t("st.whyTitle")}</h1>
          <p className="text-lg text-muted">{t("st.whyLead")}</p>
        </div>
      </div>
      <ProblemSection t={t} />
      <VerifiedSection t={t} more={false} />
      <MeetSection t={t} />
      <PrivacySection t={t} title={t("st.privacyTitle")} />
      <div className="pt-16 md:pt-20" />
      <FinalCta t={t} signedIn={signedIn} />
    </>
  );
}
