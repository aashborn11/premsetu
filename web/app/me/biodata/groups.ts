import { tongueText } from "@/lib/tongues";
import { heightText, incomeText, maritalLabel, optLabel, relLabel, siblingsText, type T } from "@/lib/i18n-dict";
import { communityText, placeText, workText } from "@/lib/words";
import type { Profile } from "@/lib/data";

/** Kundali facts for the biodata, when the person added birth details. */
export type BioAstro = { rashi: string; nakshatra: string; time: string | null; place: string } | null;
/** What the owner chose to put on this copy: a biodata is passed around, so the birth details stay off until they say so. */
export type BioShow = { dob: boolean; birth: boolean };

/** The biodata's fact groups, shared by the page and the image so both say the same thing. Empty rows are dropped. */
export function bioGroups(t: T, p: Profile, astro: BioAstro = null, lang: "en" | "hi" = "en", show: BioShow = { dob: false, birth: false }): { title: string; rows: [string, string][] }[] {
  const groups: { title: string; rows: [string, string | null][] }[] = [
    { title: t("p.secBasics"), rows: [
      [t("p.age"), `${p.age}`],
      [t("reg.dob"), show.dob && p.date_of_birth ? new Date(`${p.date_of_birth.slice(0, 10)}T12:00:00Z`).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null],
      [t("p.lives"), placeText(p.city, p.state, lang) || null],
      [t("p.marital"), maritalLabel(t, p.marital_status, p.gender)],
      [t("p.height"), heightText(t, p.height_cm)],
      [t("p.tongue"), tongueText(lang, p.mother_tongue)],
    ] },
    { title: t("p.secWork"), rows: [
      [t("p.education"), p.education],
      [t("p.work"), workText(lang, p.profession, p.gender)],
      [t("p.income"), incomeText(t, p.annual_income_lakh)],
    ] },
    { title: t("p.secFamily"), rows: [
      [t("p.religion"), [relLabel(t, p.religion), communityText(lang, p.community)].filter(Boolean).join(", ") || null],
      [t("p.family"), optLabel(t, p.family_type)],
      [t("p.father"), workText(lang, p.father_work)],
      [t("p.mother"), workText(lang, p.mother_work, "female")],
      [t("p.siblings"), siblingsText(t, p.brothers, p.sisters)],
      [t("p.diet"), optLabel(t, p.diet)],
      [t("p.manglik"), optLabel(t, p.manglik)],
    ] },
    ...(astro ? [{ title: t("hk.eyebrow"), rows: [[t("kd.rashi"), astro.rashi], [t("kd.nakshatra"), astro.nakshatra], [t("kd.time"), show.birth ? astro.time : null], [t("kd.place"), show.birth ? astro.place : null]] as [string, string | null][] }] : []),
  ];
  return groups
    .map((g) => ({ title: g.title, rows: g.rows.filter((r): r is [string, string] => !!r[1]) }))
    .filter((g) => g.rows.length > 0);
}
