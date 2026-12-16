import type { Metadata } from "next";
import Link from "next/link";
import { myShortlist } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { ProfileCard } from "@/components/profile-card";
import { getT } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("me.shortlist"), robots: { index: false } };
}

export default async function SavedPage() {
  const v = await requireViewer("/me/saved");
  const cards = await myShortlist(v.id);
  const t = await getT();
  return (
    <div className="container-page py-10 grid gap-6">
      <div className="grid gap-2">
        <Link href="/me" className="text-sm">{t("common.back")}</Link>
        <h1 className="text-3xl font-semibold">{t("me.shortlist")}</h1>
        <p className="text-muted">{t("sl.lead")}</p>
      </div>
      {cards.length === 0 ? (
        <div className="card p-6 grid gap-3 justify-items-start">
          <p>{t("sl.empty")}</p>
          <Link href="/browse" className="btn btn-primary">{t("common.browse")}</Link>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => <ProfileCard key={c.id} card={c} isMember={v.isMember} />)}
        </ul>
      )}
    </div>
  );
}
