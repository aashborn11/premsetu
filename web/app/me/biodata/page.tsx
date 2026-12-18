import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Phone } from "lucide-react";
import { getMyProfile } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { heightText, incomeText, optLabel, relLabel, type Key } from "@/lib/i18n-dict";
import { phoneLabel, placeText } from "@/lib/fields";
import { Avatar } from "@/components/avatar";
import { PrintButton } from "./print-button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("bio.title"), robots: { index: false } };
}

/** A one-page biodata of your own profile, the way families pass them around: print it or save it as a PDF.
    Only your own details, and your phone number only when you switch it on. */
export default async function BiodataPage({ searchParams }: { searchParams: Promise<{ phone?: string }> }) {
  const [{ phone: withPhone }, v] = await Promise.all([searchParams, requireViewer("/me/biodata")]);
  const p = await getMyProfile(v.id);
  if (!p) redirect("/me");
  const t = await getT();
  const showPhone = withPhone === "1" && !!p.phone;
  const groups: { title: string; rows: [string, string | null][] }[] = [
    { title: t("p.secBasics"), rows: [
      [t("p.age"), `${p.age}`],
      [t("p.lives"), placeText(p.city, p.state) || null],
      [t("p.marital"), optLabel(t, p.marital_status)],
      [t("p.height"), heightText(t, p.height_cm)],
      [t("p.tongue"), p.mother_tongue],
    ] },
    { title: t("p.secWork"), rows: [
      [t("p.education"), p.education],
      [t("p.work"), p.profession],
      [t("p.income"), incomeText(t, p.annual_income_lakh)],
    ] },
    { title: t("p.secFamily"), rows: [
      [t("p.religion"), [relLabel(t, p.religion), p.community].filter(Boolean).join(", ") || null],
      [t("p.family"), optLabel(t, p.family_type)],
      [t("p.diet"), optLabel(t, p.diet)],
      [t("p.manglik"), optLabel(t, p.manglik)],
    ] },
  ];

  return (
    <div className="container-narrow max-w-3xl py-10 grid gap-5">
      <div className="grid gap-2 print:hidden">
        <Link href="/me" className="text-sm">{t("common.back")}</Link>
        <h1 className="text-3xl font-semibold">{t("bio.title")}</h1>
        <p className="text-muted">{t("bio.lead")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <PrintButton label={t("bio.print")} />
        {p.phone && (
          <Link href={showPhone ? "/me/biodata" : "/me/biodata?phone=1"} replace scroll={false} aria-pressed={showPhone}
            className={`chip no-underline ${showPhone ? "!border-rose bg-rose-soft text-rose-ink" : "text-ink"}`}>
            <Phone size={15} aria-hidden="true" />{t("bio.phoneOn")}
          </Link>
        )}
      </div>

      <article className="bio-sheet card p-6 md:p-9 grid gap-6" aria-labelledby="bio-name">
        <header className="flex items-center gap-5 border-b border-line pb-5">
          <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path} size={104} rounded="card" version={p.updated_at} alt={t("sc.photoOf", { name: p.full_name })} />
          <div className="grid gap-1 min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-ink">{t("bio.title")}</p>
            <h2 id="bio-name" className="text-3xl font-semibold leading-tight">{p.full_name}</h2>
            <p className="text-muted">{[`${p.age}`, placeText(p.city, p.state)].filter(Boolean).join(" · ")}</p>
            {showPhone && <p className="font-semibold flex items-center gap-1.5"><Phone size={15} aria-hidden="true" />{phoneLabel(p.phone)}</p>}
          </div>
        </header>
        {p.about && (
          <section className="grid gap-1.5" aria-labelledby="bio-about">
            <h3 id="bio-about" className="text-sm font-bold uppercase tracking-wider text-muted">{t("p.about")}</h3>
            <p className="whitespace-pre-line">{p.about}</p>
          </section>
        )}
        {groups.map((g) => {
          const rows = g.rows.filter((r): r is [string, string] => !!r[1]);
          return rows.length === 0 ? null : (
            <section key={g.title} className="grid gap-2 break-inside-avoid">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted">{g.title}</h3>
              <dl className="grid sm:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-2">
                {rows.map(([k, val]) => (
                  <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-2 border-b border-line/60 pb-1.5">
                    <dt className="text-muted">{k}</dt><dd className="font-medium">{val}</dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
        {(p.prompts ?? []).length > 0 && (
          <section className="grid gap-3 break-inside-avoid">
            {(p.prompts ?? []).map((x) => (
              <figure key={x.q} className="grid gap-0.5">
                <figcaption className="text-sm font-bold text-rose-ink">{t(`pq.${x.q}` as Key)}</figcaption>
                <blockquote>{x.a}</blockquote>
              </figure>
            ))}
          </section>
        )}
        <footer className="text-xs text-muted border-t border-line pt-3">PremSetu</footer>
      </article>
    </div>
  );
}
