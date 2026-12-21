import type { Metadata } from "next";
import { ListenButton } from "@/components/listen-button";
import { Toran } from "@/components/festive";
import Link from "next/link";
import { ChevronDown, Flag, Phone } from "lucide-react";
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
    <Toran id="pg-toran" className="opacity-80" />
    <div className="container-narrow max-w-3xl pt-6 pb-12 md:pt-8 grid gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl md:text-4xl font-semibold">{t("sf.title")}</h1>
        <ListenButton text={TIPS.map((n) => `${t(`sf.t${n}` as Key)}. ${t(`sf.b${n}` as Key)}`).join(" ")}
          labels={{ listen: t("ls.listenAll"), stop: t("ls.stop") }} />
      </div>
      <ol className="grid gap-2">
        {TIPS.map((n) => (
          <li key={n}>
            <details open={n === 1} className="card group">
              <summary className="flex items-center gap-4 px-5 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <span className="font-display text-2xl font-semibold leading-none text-saffron-ink w-8" aria-hidden="true">
                  {String(n).padStart(2, "0")}
                </span>
                <h2 className="font-semibold text-lg flex-1">{t(`sf.t${n}` as Key)}</h2>
                <ChevronDown size={18} aria-hidden="true" className="text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="text-muted px-5 pb-5 sm:pl-[4.25rem]">{t(`sf.b${n}` as Key)}</p>
            </details>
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
