import Link from "next/link";
import { ArrowRight, MessageCircleHeart, ScrollText, Sparkles } from "lucide-react";
import type { T } from "@/lib/i18n-dict";

/** Home: a small, picture-first invitation to the kundali, Guna Milan and Jyotish Baba. */
export function KundaliTeaser({ t, href, babaSoon = false }: { t: T; href: string; babaSoon?: boolean }) {
  const chips = [
    { icon: ScrollText, text: t("hk.c1") },
    { icon: Sparkles, text: t("hk.c2") },
    // Until the AI key is set, say plainly that Baba is coming.
    { icon: MessageCircleHeart, text: babaSoon ? t("hk.c3soon") : t("hk.c3") },
  ];
  return (
    <section className="container-page pb-12 md:pb-16" aria-labelledby="hk-h">
      <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#3a1b22] to-[#6f1f2e] text-white p-6 sm:p-9 grid gap-6 md:grid-cols-[1.2fr_1fr] items-center">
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
        {/* A drawn kundali with a guna ring: decoration only. */}
        <svg viewBox="0 0 220 220" aria-hidden="true" className="w-56 sm:w-64 justify-self-center">
          <g fill="none" stroke="#f3c97a" strokeWidth="1.6" opacity="0.9">
            <rect x="20" y="20" width="180" height="180" rx="8" />
            <path d="M20 20 L200 200 M200 20 L20 200 M110 20 L200 110 L110 200 L20 110 Z" />
          </g>
          <g fill="#fff" fontSize="11" fontWeight="700" textAnchor="middle" opacity="0.9">
            <text x="110" y="70">Asc</text><text x="65" y="45">Ve</text><text x="155" y="45">Mo</text><text x="65" y="115">Ju</text>
            <text x="155" y="115">Su</text><text x="110" y="160">Ma</text>
          </g>
          <circle cx="172" cy="172" r="36" fill="#3a1b22" stroke="#e3a23a" strokeWidth="6" strokeDasharray={`${(28 / 36) * 226} 226`} transform="rotate(-90 172 172)" />
          <text x="172" y="170" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="700">28</text>
          <text x="172" y="185" textAnchor="middle" fill="#f3c97a" fontSize="9" fontWeight="700">/ 36</text>
        </svg>
      </div>
    </section>
  );
}
