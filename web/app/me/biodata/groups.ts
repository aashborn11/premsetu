import { tongueText } from "@/lib/tongues";
import { heightText, incomeText, optLabel, relLabel, siblingsText, type T } from "@/lib/i18n-dict";
import { placeText, workText } from "@/lib/words";
import type { Profile } from "@/lib/data";

/** The biodata's fact groups, shared by the page and the image so both say the same thing. Empty rows are dropped. */
/** Kundali facts for the biodata, when the person added birth details: names only, never the birth time or place. */
export type BioAstro = { rashi: string; nakshatra: string } | null;

export function bioGroups(t: T, p: Profile, astro: BioAstro = null, lang: "en" | "hi" = "en"): { title: string; rows: [string, string][] }[] {
  const groups: { title: string; rows: [string, string | null][] }[] = [
    { title: t("p.secBasics"), rows: [
      [t("p.age"), `${p.age}`],
      [t("p.lives"), placeText(p.city, p.state, lang) || null],
      [t("p.marital"), optLabel(t, p.marital_status)],
      [t("p.height"), heightText(t, p.height_cm)],
      [t("p.tongue"), tongueText(lang, p.mother_tongue)],
    ] },
    { title: t("p.secWork"), rows: [
      [t("p.education"), p.education],
      [t("p.work"), workText(lang, p.profession)],
      [t("p.income"), incomeText(t, p.annual_income_lakh)],
    ] },
    { title: t("p.secFamily"), rows: [
      [t("p.religion"), [relLabel(t, p.religion), p.community].filter(Boolean).join(", ") || null],
      [t("p.family"), optLabel(t, p.family_type)],
      [t("p.father"), workText(lang, p.father_work)],
      [t("p.mother"), workText(lang, p.mother_work)],
      [t("p.siblings"), siblingsText(t, p.brothers, p.sisters)],
      [t("p.diet"), optLabel(t, p.diet)],
      [t("p.manglik"), optLabel(t, p.manglik)],
    ] },
    ...(astro ? [{ title: t("hk.eyebrow"), rows: [[t("kd.rashi"), astro.rashi], [t("kd.nakshatra"), astro.nakshatra]] as [string, string | null][] }] : []),
  ];
  return groups
    .map((g) => ({ title: g.title, rows: g.rows.filter((r): r is [string, string] => !!r[1]) }))
    .filter((g) => g.rows.length > 0);
}
