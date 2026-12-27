import { nameProps } from "@/lib/fields";
import type { Metadata } from "next";
import { BackLink } from "@/components/me-head";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { TriangleAlert } from "lucide-react";
import { requireViewer } from "@/lib/session";
import { getMyProfile, viewProfile } from "@/lib/data";
import { getLang, getT } from "@/lib/i18n";
import { matchWith, myBirth } from "@/lib/astro/store";
import { askerOf, matchKey, readingKey, savedReading } from "@/lib/astro/baba";
import { plain } from "@/lib/astro/plain";
import { kootaMeaning, kootaName, nakshatraName, signName } from "@/lib/astro/names";
import { Toran } from "@/components/festive";
import { mangalOf } from "@/lib/astro/koota";
import { mangalClash, mangalPair } from "@/lib/astro/mangal-text";
import { PrintButton } from "@/app/me/biodata/print-button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("gr.title"), robots: { index: false } };
}

/**
 * A one-page Guna Milan report for families to print or save as PDF, the way they pass milan reports around.
 * Same rules as the Guna Milan card: members only, a live profile, both birth details. Only Moon signs,
 * nakshatras and the result: never anyone's birth date, time or place.
 */
export default async function GunaReport({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const v = await requireViewer(`/p/${id}/guna`);
  const [t, lang] = [await getT(), await getLang()];
  const r = await matchWith(v.id, id);
  if (r === "no_access") redirect(v.isMember ? `/p/${id}` : "/membership");
  if (r === "mine_missing") redirect("/me/kundali");
  const [view, me] = await Promise.all([viewProfile(v, id), getMyProfile(v.id)]);
  if (!view || !me) notFound();
  const full = view.kind === "full" ? view.profile.full_name : view.card.name;
  const them = full.split(" ")[0] ?? full;
  const mine = me.full_name.split(" ")[0] ?? me.full_name;
  if (r === "theirs_missing") {
    return (
      <div className="container-narrow max-w-2xl py-10 grid gap-4">
        <BackLink href={`/p/${id}`}>{them}</BackLink>
        <p className="text-muted">{t("gm.theirsMissing", { name: them })}</p>
      </div>
    );
  }
  const total = r.total % 1 ? r.total.toFixed(1) : String(r.total);
  const verdict = r.total >= 24 ? t("gm.good") : r.total >= 18 ? t("gm.ok") : t("gm.low");
  const sign = (s: number) => signName(s, lang);
  const people: [string, string, string][] = [
    [mine, sign(r.me.moonSign), nakshatraName(r.me.nakshatra, lang)],
    [them, sign(r.them.moonSign), nakshatraName(r.them.nakshatra, lang)],
  ];
  // Baba's reading of this match, if one was already written (shown as saved; nothing is asked of the AI here).
  const birth = await myBirth(v.id);
  const baba = birth?.place
    ? await savedReading(v.id, matchKey(readingKey(birth.dob, birth.time, birth.place, askerOf(me.managed_by, birth.gender)), id, r), lang)
    : null;
  const manglik = mangalPair(t, mangalOf(r.me), r.them.mangal, them);
  const clash = mangalClash(view.kind === "full" ? view.profile.manglik : null, r.them.mangal);

  return (
    <div className="container-narrow max-w-3xl py-8 grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <BackLink href={`/p/${id}`}>{them}</BackLink>
        <PrintButton label={t("bio.print")} />
      </div>

      <article className="bio-sheet card relative overflow-hidden px-6 pb-7 pt-24 md:px-9 grid gap-6" aria-labelledby="gr-h">
        <span aria-hidden="true" className="pointer-events-none absolute inset-2 rounded-[16px] border border-gold/70" />
        <Toran id="gr-toran" className="absolute inset-x-0 top-0" />
        <header className="grid gap-1 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-saffron-ink">{t("gr.title")}</p>
          <h1 id="gr-h" className="text-3xl font-semibold"><span {...nameProps(`${mine} ${them}`)}>{t("gr.pair", { a: mine, b: them })}</span></h1>
        </header>

        <div className="grid grid-cols-2 gap-3 text-center">
          {people.map(([name, s, nak]) => (
            <div key={name} className="rounded-2xl border border-line p-3 grid gap-0.5">
              <span className="font-semibold [overflow-wrap:anywhere]">{name}</span>
              <span className="text-sm text-muted">{s}</span>
              <span className="text-sm text-muted">{nak}</span>
            </div>
          ))}
        </div>

        <div className="grid justify-items-center gap-1">
          <p className="font-display text-5xl font-semibold leading-none">{total}<span className="text-xl text-muted"> / 36</span></p>
          <p className={`font-semibold ${r.total >= 24 ? "text-ok" : r.total >= 18 ? "text-saffron-ink" : "text-ink"}`}>{verdict}</p>
        </div>

        <table className="w-full text-sm">
          <caption className="sr-only">{t("gm.all")}</caption>
          <thead>
            <tr className="text-left text-muted">
              <th scope="col" className="py-2 font-semibold">{t("gr.part")}</th>
              <th scope="col" className="py-2 font-semibold text-right">{t("gr.points")}</th>
            </tr>
          </thead>
          <tbody>
            {r.kootas.map((k) => (
              <tr key={k.key} className="border-t border-line">
                <td className="py-2.5">
                  <span className="font-semibold">{kootaName(k.key, lang)}</span>
                  <span className="block text-muted">{kootaMeaning(k.key, lang)}</span>
                </td>
                <td className={`py-2.5 text-right font-bold tabular-nums ${k.got === 0 ? "text-rose-ink" : ""}`}>{k.got}/{k.max}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="grid gap-2 text-sm">
          {(r.nadiDosha || r.bhakootDosha) && (
            <p className="flex items-start gap-2 text-rose-ink">
              <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              {[r.nadiDosha ? t("gm.nadi") : null, r.bhakootDosha ? t("gm.bhakoot") : null].filter(Boolean).join(" · ")}
            </p>
          )}
          <p>{manglik}{clash && <> {t(clash === "yes" ? "gm.saidYes" : "gm.saidNo")}</>}</p>
          {baba && (
            <section className="grid gap-1.5 rounded-2xl bg-sunken/60 p-4 my-2" aria-labelledby="gr-baba">
              <h2 id="gr-baba" className="font-sans tracking-normal font-bold text-base">{t("gb.title")}</h2>
              <div className="whitespace-pre-line leading-relaxed">{plain(baba)}</div>
            </section>
          )}
          <p className="text-muted">{t("kd.guidance")}</p>
          <p className="text-xs text-muted">{t("gr.foot")}</p>
        </div>
      </article>
    </div>
  );
}
