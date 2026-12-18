import type { Metadata } from "next";
import Link from "next/link";
import { countForPrefs, getPrefs } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { PrefsForm } from "./prefs-form";
import { getLang, getT } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("pr.title"), robots: { index: false } };
}

export default async function PreferencesPage() {
  const v = await requireViewer("/me/preferences");
  const p = await getPrefs(v.id);
  const [t, lang] = [await getT(), await getLang()];
  const d = {
    ageMin: p?.age_min ?? 21, ageMax: p?.age_max ?? 35,
    religions: p?.religions ?? [], states: p?.states ?? [], marital: p?.marital ?? [],
  };
  const fit = await countForPrefs(v, { age_min: d.ageMin, age_max: d.ageMax, religions: d.religions, states: d.states, marital: d.marital });
  return (
    <div className="container-narrow max-w-3xl py-10 grid gap-6">
      <div className="grid gap-2">
        <Link href="/me" className="text-sm">{t("common.back")}</Link>
        <h1 className="text-3xl font-semibold">{t("pr.title")}</h1>
        <p className="text-muted">{t("pr.lead")}</p>
      </div>
      <div className="card p-5 md:p-7">
        <PrefsForm d={d} fit={fit} isMember={v.isMember} lang={lang} />
      </div>
    </div>
  );
}
