import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Toran } from "@/components/festive";
import type { Profile } from "@/lib/data";
import type { Step } from "@/lib/start-steps";
import { heightText, maritalLabel, optLabel, relLabel, siblingsText, type Key, type Lang, type T } from "@/lib/i18n-dict";
import { communityText, placeText, workText } from "@/lib/words";
import { tongueText } from "@/lib/tongues";

/** The facts of a profile in the order a family reads a biodata, each with the screen that asks for it. */
export function sheetRows(p: Profile, t: T, lang: Lang): { key: Key; value: string | null; step: Step }[] {
  const join = (...xs: (string | null | undefined)[]) => xs.filter(Boolean).join(", ") || null;
  return [
    { key: "gs.height", value: join(heightText(t, p.height_cm, false), p.height_cm ? maritalLabel(t, p.marital_status, p.gender) : null), step: "body" },
    { key: "p.religion", value: join(relLabel(t, p.religion), communityText(lang, p.community)), step: "faith" },
    { key: "p.tongue", value: tongueText(lang, p.mother_tongue), step: "faith" },
    { key: "gs.lives", value: placeText(p.city, p.state, lang) || null, step: "home" },
    { key: "p.work", value: workText(lang, p.profession, p.gender), step: "work" },
    { key: "gs.studies", value: p.education, step: "work" },
    { key: "p.family", value: join(optLabel(t, p.family_type), siblingsText(t, p.brothers, p.sisters)), step: "family" },
    { key: "p.diet", value: optLabel(t, p.diet), step: "habits" },
  ];
}

/** The biodata filling up while the family answers: known lines in ink, the rest as empty lines on the paper. */
export function ProfileSheet({ p, t, lang, edit = false }: { p: Profile; t: T; lang: Lang; /** Last page: every line opens its question. */ edit?: boolean }) {
  const rows = sheetRows(p, t, lang);
  const face = <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path} size={edit ? 104 : 84} rounded="card" version={p.updated_at} alt={t("sc.photoOf", { name: p.full_name })} />;
  const link = (step: Step, what: string, body: React.ReactNode, className: string) => (edit
    ? <Link href={`/me/start?s=${step}&then=done`} className={`text-ink no-underline ${className}`}><span className="sr-only">{t("gs.change", { what })}: </span>{body}</Link>
    : <div className={className}>{body}</div>);
  return (
    <div className="relative overflow-hidden rounded-[22px] border-2 border-gold bg-surface shadow-[var(--shadow-card)]">
      <Toran />
      <div className="grid gap-4 px-5 pb-6 sm:px-6">
        <div className="flex items-center gap-4">
          {link("photo", t("ed.photo"), face, "shrink-0 rounded-[20px]")}
          <div className="grid gap-0.5 min-w-0">
            <p className="text-sm font-bold text-rose-ink">{t("bio.title")}</p>
            <p className="font-display text-[1.7rem] leading-tight [overflow-wrap:anywhere]">{p.full_name}, {p.age}</p>
            {edit && !p.photo_path && <Link href="/me/start?s=photo&then=done" className="inline-flex items-center gap-1 text-sm font-semibold"><Plus size={14} aria-hidden="true" />{t("ed.addPhoto")}</Link>}
          </div>
        </div>
        <dl className="grid">
          {rows.map((r) => (
            <div key={r.key} className={`relative grid grid-cols-[7.25rem_minmax(0,1fr)] items-center gap-x-3 border-b border-line ${edit ? "min-h-12 hover:bg-page" : "min-h-9"}`}>
              <dt className="text-muted text-[0.95rem]">{t(r.key)}</dt>
              <dd className="flex items-center justify-between gap-3 font-semibold [overflow-wrap:anywhere]">
                {r.value ? <span>{r.value}</span> : edit ? <span className="text-warn">{t("gs.fill")}</span> : <span className="sr-only">{t("ed.notSet")}</span>}
                {edit && <Link href={`/me/start?s=${r.step}&then=done`} aria-label={t("gs.change", { what: t(r.key) })} className="shrink-0 text-muted after:absolute after:inset-0"><ChevronRight size={17} aria-hidden="true" /></Link>}
              </dd>
            </div>
          ))}
        </dl>
        {(p.about || edit) && link("about", t("ed.aboutYou"), p.about
          ? <p className="font-words text-lg leading-snug whitespace-pre-line [overflow-wrap:anywhere]">{p.about}</p>
          : <p className="font-semibold text-warn">{t("gs.about")}</p>, "block")}
      </div>
    </div>
  );
}
