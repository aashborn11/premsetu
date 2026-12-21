import type { Card } from "@/lib/data";
import { SuggestionCard } from "./suggestion-card";

// One person in a list (home, browse, shortlist): the same photo-first card everywhere.
export async function ProfileCard({ card, isMember, priority = false, saved, after, guna }: { card: Card; isMember: boolean; priority?: boolean; saved?: boolean; after?: React.ReactNode; guna?: number }) {
  return <SuggestionCard card={card} isMember={isMember} extra priority={priority} saved={saved} after={after} guna={guna} />;
}
