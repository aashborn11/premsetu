import type { Metadata } from "next";
import { PREFS_KEYS, PREFS_PREFIXES } from "@/lib/i18n-keys";
import { pickPrefix } from "@/lib/i18n-dict";
import { MeHead } from "@/components/me-head";
import { countForPrefs, getMyProfile, getPrefs } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { usesKundali } from "@/lib/faith";
import { myBirth } from "@/lib/astro/store";
import { PrefsForm } from "./prefs-form";
import { getLang, getT } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("pr.title"), robots: { index: false } };
}

export default async function PreferencesPage() {
  const v = await requireViewer("/me/preferences");
  const [p, me, birth] = await Promise.all([getPrefs(v.id), v.hasProfile ? getMyProfile(v.id) : null, v.hasProfile ? myBirth(v.id) : null]);
  const [t, lang] = [await getT(), await getLang()];
  const d = {
    ageMin: p?.age_min ?? 21, ageMax: p?.age_max ?? 35,
    religions: p?.religions ?? [], states: p?.states ?? [], marital: p?.marital ?? [],
    noManglik: p?.no_manglik ?? false, minHeight: p?.min_height ?? null, community: p?.community ?? "", vegOnly: p?.veg_only ?? false,
  };
  const fit = await countForPrefs(v, { age_min: d.ageMin, age_max: d.ageMax, religions: d.religions, states: d.states, marital: d.marital,
    no_manglik: d.noManglik, min_height: d.minHeight, community: d.community || null, veg_only: d.vegOnly });
  return (
    <div className="container-narrow max-w-3xl pt-6 pb-10 grid gap-6">
      <MeHead back={t("common.back")} title={t("pr.title")} lead={t("pr.lead")} />
      <div className="card p-5 md:p-7">
        <PrefsForm d={d} fit={fit} isMember={v.isMember} askManglik={usesKundali(me?.religion, !!birth?.place) || d.noManglik} lang={lang} strings={pickPrefix(lang, PREFS_PREFIXES, PREFS_KEYS)} />
      </div>
    </div>
  );
}
