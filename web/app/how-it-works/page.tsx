import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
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
      <div className="bg-glow">
        <div className="container-page pt-12 md:pt-16 grid gap-3 [&>*]:max-w-3xl">
          <p className="eyebrow">{t("nav.how")}</p>
          <h1 className="text-4xl md:text-5xl font-semibold">{t("st.howTitle")}</h1>
          <p className="text-lg text-muted">{t("st.stepsLead")}</p>
        </div>
      </div>
      <div className="container-page py-12 md:py-16 grid gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-14 items-start">
        <StepsSection t={t} title={t("st.five")} signedIn={signedIn} />
        <RegisterWays t={t} />
      </div>
      <MeetSection t={t} art={["rohan", "aditi"]} />
      <FinalCta t={t} signedIn={signedIn} />
    </>
  );
}
