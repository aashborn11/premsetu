import type { Metadata } from "next";
import Link from "next/link";
import { getPrefs, myShortlist, suggestions } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { ProfileCard } from "@/components/profile-card";
import { getT } from "@/lib/i18n";
import { EmptyState } from "@/components/empty-state";
import { Bookmark } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("me.shortlist"), robots: { index: false } };
}

export default async function SavedPage() {
  const v = await requireViewer("/me/saved");
  const cards = await myShortlist(v.id);
  const t = await getT();
  // Empty shortlist: offer a few suggested people to start with instead of a dead end.
  let ideas: Awaited<ReturnType<typeof suggestions>> = [];
  if (cards.length === 0 && v.seeking) {
    const prefs = await getPrefs(v.id);
    if (prefs) ideas = (await suggestions(v, prefs)).slice(0, 4);
  }
  return (
    <div className="container-page py-10 grid gap-6">
      <div className="grid gap-2">
        <Link href="/me" className="text-sm">{t("common.back")}</Link>
        <h1 className="text-3xl font-semibold">{t("me.shortlist")}</h1>
        <p className="text-muted">{t("sl.lead")}</p>
      </div>
      {cards.length === 0 ? (
        <div className="card px-6">
          <EmptyState icon={Bookmark} title={t("empty.slTitle")}
            actions={<Link href="/browse" className="btn btn-primary">{t("common.browse")}</Link>}>
            {t("empty.slBody")}
          </EmptyState>
        </div>
      ) : null}
      {cards.length === 0 && ideas.length > 0 && (
        <section className="grid gap-4" aria-labelledby="ideas-h">
          <h2 id="ideas-h" className="text-xl font-semibold">{t("sl.ideas")}</h2>
          <ul className="grid gap-3 sm:gap-5 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {ideas.map((c) => <ProfileCard key={c.id} card={c} isMember={v.isMember} saved={false} />)}
          </ul>
        </section>
      )}
      {cards.length > 0 && (
        <ul className="grid gap-3 sm:gap-5 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {cards.map((c) => <ProfileCard key={c.id} card={c} isMember={v.isMember} saved />)}
        </ul>
      )}
    </div>
  );
}
