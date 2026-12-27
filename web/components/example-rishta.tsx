"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Heart, MapPin, MessageCircle, Phone, RotateCcw, UserRound } from "lucide-react";
import { Setu } from "@/components/setu";
import { tr, type Strings } from "@/lib/i18n-client";
import type { EXAMPLE_KEYS } from "@/lib/i18n-keys";

/**
 * Home: how a rishta starts, played on one example profile. Press "Send interest" and your side of the bridge is
 * built; a moment later she says yes, builds hers, and the number opens where you meet. An invented person and a drawn face, and it says so; nothing is sent anywhere.
 */
export function ExampleRishta({ s }: { s: Strings<(typeof EXAMPLE_KEYS)[number]> }) {
  const t = tr(s);
  // 0: looking at the profile, 1: interest sent, 2: she said yes.
  const [at, setAt] = useState<0 | 1 | 2>(0);
  const again = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (at !== 1) return;
    const id = setTimeout(() => setAt(2), 1700);
    return () => clearTimeout(id);
  }, [at]);
  useEffect(() => { if (at === 2) again.current?.focus({ preventScroll: true }); }, [at]);
  const steps = [["ex.s1t", "ex.s1b"], ["ex.s2t", "ex.s2b"], ["ex.s3t", "ex.s3b"]] as const;

  return (
    <section className="container-page py-14 md:py-20 grid items-center gap-x-16 gap-y-8 lg:grid-cols-[1fr_24rem]" aria-labelledby="ex-h">
      <h2 id="ex-h" className="text-[2.1rem] sm:text-5xl max-lg:text-center lg:self-end lg:text-[3.4rem]">{t("ex.title")}</h2>

      <div className="relative mx-auto w-full max-w-[24rem] lg:row-span-2 lg:col-start-2 lg:row-start-1">
        <div className="overflow-hidden rounded-[28px] border border-line-strong bg-surface shadow-[var(--shadow-lift)]">
          <div className="relative aspect-[1/1] overflow-hidden bg-sunken">
            <Image src="/art/maya.webp" alt={t("ex.alt")} width={480} height={600} sizes="24rem" className={`absolute inset-0 size-full object-cover object-top transition-transform duration-700 ${at === 2 ? "scale-105" : ""}`} />
            <span className="badge badge-glass absolute left-3 top-3 text-[0.8rem]">{t("ex.tag")}</span>
            <span className="badge badge-glass absolute bottom-3 left-3 text-[0.8rem] font-bold"><span aria-hidden="true" className="text-saffron-ink">✦</span>{t("ex.guna")}</span>
          </div>
          <div className="grid gap-3 p-5">
            <div className="grid gap-0.5">
              <p className="font-display text-[1.7rem] leading-tight">{t("ex.name")}</p>
              <p className="flex items-center gap-1.5 text-muted"><MapPin size={15} aria-hidden="true" />{t("ex.place")}</p>
              <p>{t("ex.facts")}</p>
            </div>
            {/* The same height at every step, so nothing below the card moves. */}
            <div className="grid min-h-[14.5rem] content-between gap-3" aria-live="polite">
              {at === 0 ? (
                <blockquote className="grid gap-1 border-t border-line pt-3">
                  <span className="text-sm font-bold text-rose-ink">{t("ex.q")}</span>
                  <span className="font-words text-xl leading-snug">{t("ex.a")}</span>
                </blockquote>
              ) : (
                <div className="grid gap-2.5 border-t border-line pt-3 animate-rise">
                  <Setu left={2} right={at === 2 ? 2 : 0} mid={at === 2}
                    a={<span className="grid size-11 place-items-center rounded-full bg-action text-white"><UserRound size={22} /></span>}
                    b={<Image src="/art/maya.webp" alt="" width={44} height={44} className="size-11 rounded-full object-cover object-top" />} />
                  {at === 2 && (
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 font-bold text-ok"><Check size={17} strokeWidth={3} aria-hidden="true" />{t("ex.yes")}</p>
                      <button ref={again} type="button" className="btn btn-quiet btn-sm" onClick={() => setAt(0)}><RotateCcw size={16} aria-hidden="true" />{t("ex.again")}</button>
                    </div>
                  )}
                </div>
              )}
              {at === 0 && (
                <button type="button" className="btn btn-primary btn-lg w-full" onClick={() => setAt(1)}><Heart size={18} aria-hidden="true" />{t("ex.send")}</button>
              )}
              {at === 1 && (
                <p className="btn btn-lg w-full bg-rose-soft text-rose-ink"><span className="size-2.5 rounded-full bg-rose motion-safe:animate-ping" aria-hidden="true" />{t("ex.waiting")}</p>
              )}
              {at === 2 && (
                <div className="flex flex-wrap items-center gap-2 animate-rise">
                  <span className="inline-flex items-center gap-2 rounded-full bg-ok-soft px-4 min-h-11 font-bold text-ok tabular-nums"><Phone size={16} aria-hidden="true" />98••• ••210</span>
                  <span className="grid size-11 place-items-center rounded-full bg-ok-soft text-ok" title="WhatsApp"><MessageCircle size={18} aria-hidden="true" /><span className="sr-only">WhatsApp</span></span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:self-start max-lg:justify-items-center">
      <ol className="grid gap-5">
        {steps.map(([title, body], i) => (
          <li key={title} aria-current={at === i ? "step" : undefined}
            className="grid grid-cols-[2.6rem_minmax(0,1fr)] gap-x-3">
            <span aria-hidden="true" className={`font-display text-4xl leading-none ${at === i ? "text-rose" : "text-saffron-ink"}`}>{i + 1}</span>
            <span className="grid gap-0.5">
              <span className={`text-xl font-bold leading-tight ${at === i ? "text-rose" : ""}`}>{t(title)}</span>
              <span className="max-w-[34ch] text-muted">{t(body)}</span>
            </span>
          </li>
        ))}
      </ol>
      <Link href="/how-it-works" className="btn btn-quiet justify-self-start max-lg:justify-self-center lg:ml-8">{t("st.stepsCta")}<ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
    </section>
  );
}
