import type { Metadata } from "next";
import { GUNA_CALC_KEYS } from "@/lib/i18n-keys";
import { pick } from "@/lib/i18n-dict";
import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import { getLang, getT } from "@/lib/i18n";
import { currentViewer } from "@/lib/session";
import { Toran } from "@/components/festive";
import { GunaCalc } from "./guna-calc";
import { babaReady } from "@/lib/astro/baba";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("gc.title"), description: t("gc.meta") };
}

/** Free Guna Milan for anyone: two birth dates, the score at once. Worked out in the browser; nothing is saved. */
export default async function GunaMilanPage() {
  const [t, lang, v] = await Promise.all([getT(), getLang(), currentViewer()]);
  return (
    <div className="bg-glow min-h-[60vh]">
      <Toran id="gc-toran" className="opacity-80" />
      <div className="container-page max-w-3xl py-6 md:py-10 grid gap-6">
        <div className="grid gap-1">
          <p className="eyebrow">{t("hk.eyebrow")}</p>
          <h1 className="text-3xl md:text-4xl font-semibold">{t("gc.title")}</h1>
          <p className="text-muted flex items-center gap-1.5"><Lock size={14} aria-hidden="true" />{t("gc.private")}</p>
        </div>
        <GunaCalc lang={lang} strings={pick(lang, GUNA_CALC_KEYS)} />
        <div className="card p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between bg-blush !border-rose/30">
          <p className="font-semibold">{t(v ? (babaReady() ? "gc.ctaMember" : "gc.ctaMemberSoon") : "gc.ctaVisitor")}</p>
          <Link href={v ? "/me/kundali" : "/register"} className="btn btn-primary">{t(v ? "hk.cta" : "nav.create")}<ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
        <p className="text-xs text-muted">{t("kd.guidance")}</p>
      </div>
    </div>
  );
}
