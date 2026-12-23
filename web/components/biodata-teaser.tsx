import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, CheckCheck } from "lucide-react";
import { Toran } from "@/components/festive";
import type { Key, T } from "@/lib/i18n-dict";

const ROWS: [Key, Key][] = [["bx.r1", "bx.v1"], ["bx.r2", "bx.v2"], ["bx.r3", "bx.v3"], ["bx.r4", "bx.v4"], ["bx.r5", "bx.v5"]];

/** Home: the biodata every profile gets, shown as the thing itself (an invented person), with the family's reply on top. */
export function BiodataTeaser({ t, href }: { t: T; href: string }) {
  return (
    <section className="bg-marigold-soft/70 overflow-hidden" aria-labelledby="bx-h">
      <div className="container-page grid items-center gap-x-16 gap-y-10 py-14 md:py-20 lg:grid-cols-[24rem_1fr]">
        <div className="grid gap-5 max-lg:text-center max-lg:justify-items-center lg:order-2">
          <h2 id="bx-h" className="max-w-[16ch] text-[2.1rem] sm:text-5xl lg:text-[3.4rem]">{t("bx.title")}</h2>
          <ul className="grid gap-2.5 text-lg text-left">
            {(["bx.1", "bx.2", "bx.3"] as const).map((k) => (
              <li key={k} className="flex items-start gap-3"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-ok text-white" aria-hidden="true"><Check size={14} strokeWidth={3} /></span>{t(k)}</li>
            ))}
          </ul>
          <Link href={href} className="btn btn-primary btn-lg justify-self-start max-lg:justify-self-center">{t("bx.cta")}<ArrowRight size={18} aria-hidden="true" /></Link>
        </div>

        <figure className="relative mx-auto w-full max-w-[23rem] pb-8 lg:order-1">
          <div className="relative overflow-hidden rounded-[22px] border-2 border-gold bg-surface shadow-[var(--shadow-lift)] lg:-rotate-2">
            <Toran id="bx-toran" />
            <div className="grid gap-4 px-6 pb-16">
              <div className="grid grid-cols-[6.5rem_1fr] items-center gap-4">
                <span className="arch block w-full"><Image src="/art/dev.webp" alt={t("bx.alt")} width={480} height={600} sizes="7rem" className="block aspect-[5/6] w-full object-cover object-top" /></span>
                <div className="grid gap-1">
                  <p className="text-sm font-bold text-rose-ink">{t("bio.title")}</p>
                  <p className="font-display text-[1.7rem] leading-tight">{t("bx.name")}</p>
                  <p className="text-muted">{t("bx.place")}</p>
                </div>
              </div>
              <dl className="grid text-[0.95rem]">
                {ROWS.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[6.5rem_1fr] gap-4 border-b border-line py-1.5"><dt className="text-muted">{t(k)}</dt><dd className="font-semibold">{t(v)}</dd></div>
                ))}
              </dl>
              <p className="font-words text-lg leading-snug">{t("bx.say")}</p>
            </div>
          </div>
          {/* What happens next in every family group. */}
          <p className="absolute -bottom-1 right-0 max-w-[17rem] rounded-2xl rounded-br-md bg-[#dcf5d3] px-4 py-2.5 text-[#17351c] shadow-[var(--shadow-lift)] sm:-right-6">
            <span className="block text-sm font-bold text-[#8a2440]">{t("bx.who")}</span>
            {t("bx.msg")} <CheckCheck size={16} className="inline text-[#1f6fa8]" aria-hidden="true" />
          </p>
          <figcaption className="sr-only">{t("ex.tag")}</figcaption>
        </figure>
      </div>
    </section>
  );
}
