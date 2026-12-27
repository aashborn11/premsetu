import type { Card } from "@/lib/data";
import { SuggestionCard } from "./suggestion-card";

/** The grid for a list of people: photo cards for members, short rows for everyone who sees no photos. */
export const peopleGrid = (isMember: boolean) =>
  isMember ? "people-grid grid gap-3 sm:gap-5 grid-cols-2 md:grid-cols-3 lg:grid-cols-4" : "grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3";

// One person in a list (home, browse, shortlist): the same photo-first card everywhere.
export async function ProfileCard({ card, isMember, priority = false, saved, after, corner, ask, guna }: { card: Card; isMember: boolean; priority?: boolean; saved?: boolean; after?: React.ReactNode; corner?: React.ReactNode; ask?: boolean; guna?: number }) {
  return <SuggestionCard card={card} isMember={isMember} priority={priority} saved={saved} after={after} corner={corner} ask={ask} guna={guna} />;
}
