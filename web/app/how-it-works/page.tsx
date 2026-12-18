import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { FinalCta, MeetSection, RegisterWays, StepsSection } from "@/components/story";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("nav.how"), description: t("st.stepsLead") };
}

export default async function HowItWorksPage() {
  const t = await getT();
  return (
    <>
      <div className="bg-glow">
        <div className="container-page pt-12 md:pt-16 grid gap-3 max-w-3xl">
          <p className="eyebrow">{t("nav.how")}</p>
          <h1 className="text-4xl md:text-5xl font-semibold">{t("st.howTitle")}</h1>
          <p className="text-lg text-muted">{t("home.lead")}</p>
        </div>
      </div>
      <StepsSection t={t} detailed title={t("st.five")} />
      <RegisterWays t={t} />
      <MeetSection t={t} art={["rohan", "aditi"]} />
      <FinalCta t={t} />
    </>
  );
}
