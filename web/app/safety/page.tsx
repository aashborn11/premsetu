import type { Metadata } from "next";
import { ListenButton } from "@/components/listen-button";
import { PageHero } from "@/components/page-hero";
import Link from "next/link";
import { Flag, Phone } from "lucide-react";
import { getT } from "@/lib/i18n";
import type { Key } from "@/lib/i18n-dict";
import { RedFlagQuiz } from "@/components/red-flag-quiz";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("footer.safety"), description: t("sf.lead") };
}

const TIPS = [1, 2, 3, 4, 5, 6] as const;
// Situation number and whether it is a red flag.
const QUIZ = [[1, true], [2, false], [3, true], [4, false], [5, true], [6, true]] as const;

export default async function SafetyPage() {
  const t = await getT();
  return (
    <>
    <PageHero narrow title={t("sf.title")} art="safe">
        <ListenButton text={TIPS.map((n) => `${t(`sf.t${n}` as Key)}. ${t(`sf.b${n}` as Key)}`).join(" ")}
          labels={{ listen: t("ls.listenAll"), stop: t("ls.stop") }} />
    </PageHero>
    <div className="container-narrow max-w-3xl pt-4 pb-14 grid gap-12">
      <ol className="grid gap-x-12 gap-y-7 sm:grid-cols-2">
        {TIPS.map((n) => (
          <li key={n} className="grid gap-1 content-start border-t-2 border-gold pt-4">
            <h2 className="text-2xl"><span className="mr-2 text-saffron-ink" aria-hidden="true">{n}</span>{t(`sf.t${n}` as Key)}</h2>
            <p className="text-muted">{t(`sf.b${n}` as Key)}</p>
          </li>
        ))}
      </ol>
      <RedFlagQuiz
        items={QUIZ.map(([n, flag]) => ({ text: t(`sfq.q${n}` as Key), flag, why: t(`sfq.w${n}` as Key) }))}
        copy={{ title: t("sfq.title"), ok: t("sfq.ok"), flag: t("sfq.flag"), right: t("sfq.right"), wrong: t("sfq.wrong"),
          next: t("sfq.next"), again: t("sfq.again"), score: t("sfq.score"), of: t("sfq.of") }}
      />
      <section className="rounded-[20px] bg-plum text-white p-6 md:p-8 grid gap-4" aria-labelledby="report">
        <div className="grid gap-1">
          <h2 id="report" className="font-semibold text-2xl text-white">{t("sf.reportTitle")}</h2>
          <p className="text-white/85">{t("sf.report")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/contact" className="btn bg-white text-plum hover:bg-white/90 no-underline">
            <Flag size={16} aria-hidden="true" /> {t("sf.contact")}
          </Link>
          <a href="tel:112" className="btn border border-white/40 text-white hover:bg-white/10 no-underline">
            <Phone size={16} aria-hidden="true" /> {t("sf.call112")}
          </a>
          <a href="tel:1930" className="btn border border-white/40 text-white hover:bg-white/10 no-underline">
            <Phone size={16} aria-hidden="true" /> {t("sf.call1930")}
          </a>
        </div>
        <p className="text-sm text-white/75">{t("sf.cyber")}</p>
      </section>
    </div>
    </>
  );
}
