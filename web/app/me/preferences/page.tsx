import type { Metadata } from "next";
import Link from "next/link";
import { getPrefs } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { PrefsForm } from "./prefs-form";

export const metadata: Metadata = { title: "What you are looking for", robots: { index: false } };

export default async function PreferencesPage() {
  const v = await requireViewer("/me/preferences");
  const p = await getPrefs(v.id);
  const d = {
    ageMin: p?.age_min ?? 21, ageMax: p?.age_max ?? 35,
    religions: p?.religions ?? [], states: p?.states ?? [], marital: p?.marital ?? [],
  };
  return (
    <div className="container-narrow max-w-3xl py-10 grid gap-6">
      <div className="grid gap-2">
        <Link href="/me" className="text-sm">← My PremSetu</Link>
        <h1 className="text-3xl font-semibold">What you are looking for</h1>
        <p className="text-muted">
          We use this to suggest people on My PremSetu. Only you see it. It does not hide you from anyone.
        </p>
      </div>
      <div className="card p-5 md:p-7">
        <PrefsForm d={d} isMember={v.isMember} />
      </div>
    </div>
  );
}
