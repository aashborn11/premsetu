import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { BadgeCheck, Languages, LockKeyhole, ShieldCheck, UserPlus } from "lucide-react";
import { BUSINESS } from "@/lib/business";
import { getT } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("footer.aboutUs"), description: t("ab.lead") };
}

export default async function AboutPage() {
  const t = await getT();
  const promises = [
    { icon: UserPlus, text: t("ab.p1") },
    { icon: ShieldCheck, text: t("ab.p2") },
    { icon: BadgeCheck, text: t("ab.p3") },
    { icon: LockKeyhole, text: t("ab.p4") },
    { icon: Languages, text: t("ab.p5") },
  ];
  return (
    <>
    <PageHero narrow title={t("ab.title")} lead={t("ab.lead")} art="everyone" />
    <div className="container-narrow max-w-3xl pt-6 pb-14 grid gap-12">
      <section className="grid gap-3" aria-labelledby="promises">
        <h2 id="promises" className="text-3xl">{t("ab.promises")}</h2>
        <ul className="grid border-t-2 border-gold">
          {promises.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-4 border-b border-line-strong py-3.5 text-lg">
              <Icon size={22} strokeWidth={1.7} className="shrink-0 text-rose" aria-hidden="true" />{text}
            </li>
          ))}
        </ul>
      </section>

      {/* The owner's details stay exactly as they were. */}
      <section className="grid gap-2 text-lg" aria-labelledby="who">
        <h2 id="who" className="text-3xl">{t("ab.who")}</h2>
        <p>
          {t("ab.runBy1")} <strong>{BUSINESS.owner}</strong>{t("ab.runBy2", { trade: BUSINESS.trade })}{" "}
          {BUSINESS.address}.
        </p>
        <p>
          {t("ab.email")} <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email.split("@")[0]}<wbr />@{BUSINESS.email.split("@")[1]}</a> · {t("ab.phone")} {BUSINESS.phone} ({t("reg.helpHours")})
        </p>
      </section>

    </div>
    </>
  );
}
