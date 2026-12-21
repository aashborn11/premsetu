"use client";

import { useMemo, useState } from "react";
import { ChevronDown, TriangleAlert } from "lucide-react";
import { tr, type Strings } from "@/lib/i18n-client";
import type { GUNA_CALC_KEYS } from "@/lib/i18n-keys";
import type { Lang } from "@/lib/i18n-dict";
import { ShareButton } from "@/components/share-button";
import { siderealMoon } from "@/lib/astro/moon";
import { gunaMilan } from "@/lib/astro/koota";
import { nakshatraOf, signOf } from "@/lib/astro/ephem";
import { kootaMeaning, kootaName, nakshatraName, signName } from "@/lib/astro/names";

type Person = { date: string; time: string };
const valid = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number(d.slice(0, 4)) >= 1940 && Number(d.slice(0, 4)) <= new Date().getFullYear();

/** Two birth dates in, the 36-point Guna Milan out, worked out on the phone itself. Nothing is sent or saved. */
export function GunaCalc({ lang, strings }: { lang: Lang; strings: Strings<(typeof GUNA_CALC_KEYS)[number]> }) {
  const t = tr(strings);
  const [bride, setBride] = useState<Person>({ date: "", time: "" });
  const [groom, setGroom] = useState<Person>({ date: "", time: "" });
  const r = useMemo(() => {
    if (!valid(bride.date) || !valid(groom.date)) return null;
    const b = siderealMoon(bride.date, bride.time || null), g = siderealMoon(groom.date, groom.time || null);
    return { ...gunaMilan(b, g), b, g };
  }, [bride, groom]);

  const card = (who: "bride" | "groom", p: Person, set: (p: Person) => void) => (
    <fieldset className="card p-4 sm:p-5 grid gap-3">
      <legend className="sr-only">{t(who === "bride" ? "gc.bride" : "gc.groom")}</legend>
      <p className="font-bold text-lg" aria-hidden="true">{t(who === "bride" ? "gc.bride" : "gc.groom")}</p>
      <label className="grid gap-1 text-sm font-semibold">{t("gc.date")}
        <input type="date" className="input text-lg" min="1940-01-01" max={new Date().toISOString().slice(0, 10)}
          value={p.date} onChange={(e) => set({ ...p, date: e.target.value })} />
      </label>
      <label className="grid gap-1 text-sm font-semibold">{t("gc.time")}
        <input type="time" className="input text-lg max-w-[12rem]" value={p.time} onChange={(e) => set({ ...p, time: e.target.value })} />
      </label>
    </fieldset>
  );

  const label = r ? (r.total >= 24 ? [t("gm.good"), "text-ok"] : r.total >= 18 ? [t("gm.ok"), "text-saffron-ink"] : [t("gm.low"), "text-rose-ink"]) : null;
  const who = (lon: number) => `${signName(signOf(lon), lang).split(" (")[0]}, ${nakshatraName(nakshatraOf(lon), lang)}`;
  return (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-2">
        {card("bride", bride, setBride)}
        {card("groom", groom, setGroom)}
      </div>
      <p className="hint">{t("gc.timeHint")}</p>
      <section aria-live="polite" aria-labelledby="gc-result" className="card p-5 grid gap-4 min-h-[7rem] content-center">
        <h2 id="gc-result" className="sr-only">{t("gm.title")}</h2>
        {!r ? (
          <div className="grid gap-3 justify-items-center text-center">
            <p className="text-muted">{t("gc.empty")}</p>
            <button type="button" className="btn btn-secondary btn-sm"
              onClick={() => { setBride({ date: "1997-02-14", time: "07:30" }); setGroom({ date: "1994-11-02", time: "18:15" }); }}>
              {t("gc.example")}
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-4">
              <span key={r.total} className="guna-ring relative grid place-items-center size-24 shrink-0 rounded-full"
                style={{ "--g": (r.total / 36) } as React.CSSProperties}>
                <span className="grid place-items-center size-[5rem] rounded-full bg-surface">
                  <span className="font-display text-3xl font-semibold leading-none">{r.total % 1 ? r.total.toFixed(1) : r.total}<span className="block text-xs font-sans font-bold text-muted text-center">/36</span></span>
                </span>
              </span>
              <div className="grid gap-1">
                <p className={`text-xl font-bold ${label![1]}`}>{label![0]}<span className="sr-only"> · {t("gm.score", { n: r.total })}</span></p>
                <p className="text-sm text-muted">{t("gc.bride")}: {who(r.b)}</p>
                <p className="text-sm text-muted">{t("gc.groom")}: {who(r.g)}</p>
              </div>
            </div>
            {(r.nadiDosha || r.bhakootDosha) && (
              <p className="flex items-start gap-2 text-sm text-rose-ink">
                <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                {[r.nadiDosha ? t("gm.nadi") : null, r.bhakootDosha ? t("gm.bhakoot") : null].filter(Boolean).join(" · ")}
              </p>
            )}
            <details className="group rounded-xl border border-line">
              <summary className="flex items-center justify-between gap-2 px-4 py-3 cursor-pointer font-semibold text-sm list-none [&::-webkit-details-marker]:hidden">
                {t("gm.all")}
                <ChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <ul className="grid gap-2 px-4 pb-4">
                {r.kootas.map((k) => (
                  <li key={k.key} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
                    <span className="text-sm"><span className="font-semibold">{kootaName(k.key, lang)}</span> <span className="text-muted">· {kootaMeaning(k.key, lang)}</span></span>
                    <span className="text-sm font-bold tabular-nums">{k.got}/{k.max}</span>
                    <span className="col-span-2 h-1.5 rounded-full bg-sunken overflow-hidden" aria-hidden="true">
                      <span className={`block h-full rounded-full ${k.got === 0 ? "bg-rose" : k.got >= k.max * 0.7 ? "bg-ok" : "bg-saffron"}`} style={{ width: `${Math.max(4, (k.got / k.max) * 100)}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            </details>
            <ShareButton path="/guna-milan" label={t("share.btn")} copied={t("share.copied")} wa={t("share.wa")}
              text={t("gc.shareText", { n: r.total % 1 ? r.total.toFixed(1) : r.total })} className="btn btn-secondary w-full" />
          </>
        )}
      </section>
    </div>
  );
}
