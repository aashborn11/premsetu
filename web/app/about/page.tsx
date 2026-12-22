import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import Link from "next/link";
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
    <div className="container-narrow max-w-3xl pt-6 pb-12 grid gap-8">
      <section className="grid gap-3" aria-labelledby="promises">
        <h2 id="promises" className="text-xl font-semibold">{t("ab.promises")}</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {promises.map(({ icon: Icon, text }) => (
            <li key={text} className="card px-4 py-3 flex items-center gap-3 font-medium">
              <span className="grid place-items-center size-9 shrink-0 rounded-full bg-rose-soft text-rose" aria-hidden="true">
                <Icon size={18} />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </section>

      {/* The owner's details stay exactly as they were. */}
      <section className="card p-6 grid gap-2" aria-labelledby="who">
        <h2 id="who" className="text-xl font-semibold">{t("ab.who")}</h2>
        <p>
          {t("ab.runBy1")} <strong>{BUSINESS.owner}</strong>{t("ab.runBy2", { trade: BUSINESS.trade })}{" "}
          {BUSINESS.address}.
        </p>
        <p>
          {t("ab.email")} <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> · {t("ab.phone")} {BUSINESS.phone} ({t("reg.helpHours")})
        </p>
      </section>

      <nav aria-label={t("ab.more")} className="flex flex-wrap gap-2">
        {([
          ["/safety", t("footer.safety")],
          ["/contact", t("footer.contact")],
          ["/terms", t("footer.terms")],
          ["/privacy", t("footer.privacy")],
          ["/refund", t("footer.refund")],
          ["/delivery", t("footer.delivery")],
        ] as [string, string][]).map(([href, label]) => (
          <Link key={href} href={href} className="chip chip-sm no-underline">{label}</Link>
        ))}
      </nav>
    </div>
    </>
  );
}
