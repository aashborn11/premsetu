import Link from "next/link";
import { ChevronDown, Lock, Sparkles, TriangleAlert } from "lucide-react";
import { matchWith } from "@/lib/astro/store";
import { kootaMeaning, kootaName, nakshatraName, signName } from "@/lib/astro/names";
import { pick, type Lang, type T } from "@/lib/i18n-dict";
import { MATCH_BABA_KEYS } from "@/lib/i18n-keys";
import { babaReady } from "@/lib/astro/baba";
import { MatchBaba } from "@/components/match-baba";
import type { Viewer } from "@/lib/data";
import { mangalOf } from "@/lib/astro/koota";
import { mangalClash, mangalPair } from "@/lib/astro/mangal-text";

/** Guna Milan with this profile: the score out of 36 as a ring and any dosha up front; the eight checks as bars in a fold. */
export async function GunaCard({ viewer, otherId, name, t, lang, relevant, said }: { viewer: Viewer; otherId: string; name: string; t: T; lang: string;
  /** Both families are ones who match kundalis: only then is anyone asked for birth details here. */ relevant: boolean;
  /** What their family wrote about manglik on the profile. */ said: string | null }) {
  if (!viewer.hasProfile || viewer.id === otherId) return null;
  if (!viewer.isMember) {
    if (!relevant) return null;
    return (
      <section className="card p-5 flex items-center gap-4" aria-labelledby="guna-h">
        <span className="grid place-items-center size-14 shrink-0 rounded-full bg-marigold-soft text-saffron-ink"><Lock size={22} aria-hidden="true" /></span>
        <div className="grid gap-1">
          <h2 id="guna-h" className="font-sans tracking-normal font-bold text-lg">{t("gm.title")}</h2>
          <Link href="/membership" className="text-sm font-semibold">{t("gm.locked")}</Link>
        </div>
      </section>
    );
  }
  const r = await matchWith(viewer.id, otherId);
  if (r === "no_access" || (typeof r === "string" && !relevant)) return null;
  if (r === "mine_missing" || r === "theirs_missing") {
    return (
      <section className="card p-5 grid gap-2" aria-labelledby="guna-h">
        <h2 id="guna-h" className="font-sans tracking-normal font-bold text-lg flex items-center gap-2"><Sparkles size={18} className="text-saffron" aria-hidden="true" />{t("gm.title")}</h2>
        {r === "mine_missing"
          ? <Link href="/me/kundali" className="btn btn-secondary justify-self-start btn-wrap">{t("gm.addMine")}</Link>
          : <p className="text-muted">{t("gm.theirsMissing", { name })}</p>}
      </section>
    );
  }
  const pct = r.total / 36;
  const clash = mangalClash(said, r.them.mangal);
  const [label, tone] = r.total >= 24 ? [t("gm.good"), "text-ok"] : r.total >= 18 ? [t("gm.ok"), "text-saffron-ink"] : [t("gm.low"), "text-rose-ink"];
  return (
    <section className="card p-5 grid gap-4" aria-labelledby="guna-h">
      <div className="flex items-center gap-4">
        <span className="guna-ring relative grid place-items-center size-20 shrink-0 rounded-full"
          style={{ "--g": pct } as React.CSSProperties}>
          <span className="grid place-items-center size-[4.1rem] rounded-full bg-surface">
            <span className="font-display text-2xl font-semibold leading-none">{r.total % 1 ? r.total.toFixed(1) : r.total}<span className="block text-[0.65rem] font-sans font-bold text-muted text-center">/36</span></span>
          </span>
        </span>
        <div className="grid gap-0.5">
          <h2 id="guna-h" className="font-sans tracking-normal font-bold text-lg">{t("gm.title")}</h2>
          <p className={`font-semibold ${tone}`}>{label}<span className="sr-only"> · {t("gm.score", { n: r.total })}</span></p>
          <p className="text-sm text-muted">{t("gm.their", { name, sign: signName(r.them.moonSign, lang).split(" (")[0]!, nak: nakshatraName(r.them.nakshatra, lang) })}</p>
        </div>
      </div>
      {(r.nadiDosha || r.bhakootDosha) && (
        <p className="flex items-start gap-2 text-sm text-rose-ink">
          <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          {[r.nadiDosha ? t("gm.nadi") : null, r.bhakootDosha ? t("gm.bhakoot") : null].filter(Boolean).join(" · ")}
        </p>
      )}
      <p className="text-sm text-muted">{mangalPair(t, mangalOf(r.me), r.them.mangal, name)}{clash && <> {t(clash === "yes" ? "gm.saidYes" : "gm.saidNo")}</>}</p>
      {/* The eight parts are there for those who want them, folded so the card stays short. */}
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
      <Link href={`/p/${otherId}/guna`} className="text-sm font-semibold justify-self-start">{t("gr.link")}</Link>
      <p className="text-xs text-muted">{t("kd.guidance")}</p>
      {babaReady()
        ? <MatchBaba other={otherId} strings={pick((lang === "hi" ? "hi" : "en") as Lang, MATCH_BABA_KEYS)} />
        : null}
    </section>
  );
}
