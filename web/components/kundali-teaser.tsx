import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MessageCircleHeart, ScrollText, Sparkles } from "lucide-react";
import type { T } from "@/lib/i18n-dict";

/** Home: a small, picture-first invitation to the kundali, Guna Milan and Jyotish Baba. */
export function KundaliTeaser({ t, href, babaReady = false }: { t: T; href: string; babaReady?: boolean }) {
  const chips = [
    { icon: ScrollText, text: t("hk.c1") },
    { icon: Sparkles, text: t("hk.c2") },
    // Baba is offered here only once he can answer: a front page should not sell what is not there yet.
    ...(babaReady ? [{ icon: MessageCircleHeart, text: t("hk.c3") }] : []),
  ];
  return (
    <section className="container-page pb-12 md:pb-16" aria-labelledby="hk-h">
      <div className="relative overflow-hidden rounded-[28px] night-panel text-white p-6 sm:p-9 grid gap-6 md:grid-cols-[1.2fr_1fr] items-center">
        <div className="grid gap-4 justify-items-start">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#f3c97a]">{t("hk.eyebrow")}</p>
          <h2 id="hk-h" className="text-3xl sm:text-4xl font-semibold text-white leading-tight">{t("hk.title")}</h2>
          <ul className="grid gap-2">
            {chips.map((c) => (
              <li key={c.text} className="flex items-center gap-2.5 font-semibold">
                <span className="grid place-items-center size-9 rounded-full bg-white/12 text-[#f3c97a]"><c.icon size={18} aria-hidden="true" /></span>{c.text}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <Link href={href} className="btn btn-on-dark btn-lg">{t("hk.cta")}<ArrowRight size={18} aria-hidden="true" /></Link>
            <Link href="/guna-milan" className="font-bold text-white underline underline-offset-4 decoration-[#f3c97a]">{t("hk.try")}</Link>
          </div>
        </div>
        <Image src="/art/scenes/astrologer.webp" alt="" width={720} height={720} sizes="(min-width: 768px) 24rem, 80vw"
          className="-mb-6 mt-2 h-auto w-full max-w-80 justify-self-center sm:-mb-9 md:mt-0 md:max-w-96 md:self-end md:-mt-3" />
      </div>
    </section>
  );
}
