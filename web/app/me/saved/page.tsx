import type { Metadata } from "next";
import Link from "next/link";
import { myShortlist } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { ProfileCard } from "@/components/profile-card";

export const metadata: Metadata = { title: "Your shortlist", robots: { index: false } };

export default async function SavedPage() {
  const v = await requireViewer("/me/saved");
  const cards = await myShortlist(v.id);
  return (
    <div className="container-page py-10 grid gap-6">
      <div className="grid gap-2">
        <Link href="/me" className="text-sm">← My PremSetu</Link>
        <h1 className="text-3xl font-semibold">Your shortlist</h1>
        <p className="text-muted">Only you can see this list. People who hide or delete their profile drop off it.</p>
      </div>
      {cards.length === 0 ? (
        <div className="card p-6 grid gap-3 justify-items-start">
          <p>Nothing saved yet. Press “Save to shortlist” on any profile to keep it here.</p>
          <Link href="/browse" className="btn btn-primary">Browse profiles</Link>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => <ProfileCard key={c.id} card={c} isMember={v.isMember} />)}
        </ul>
      )}
    </div>
  );
}
