import Link from "next/link";
import { Avatar } from "./avatar";
import type { Card } from "@/lib/data";
import { heightLabel } from "@/lib/fields";

// One person in a list. Plain facts, one link. Members see photos and a little more.
export function ProfileCard({ card, isMember }: { card: Card; isMember: boolean }) {
  const place = [card.city, card.state].filter(Boolean).join(", ");
  const facts = [card.religion, card.profession, isMember ? card.education : null, isMember ? heightLabel(card.height_cm)?.split(" (")[0] : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <li className="card relative p-4 flex gap-4 items-start hover:border-line-strong transition-colors">
      <Avatar id={card.id} name={card.name} showPhoto={isMember && card.has_photo} size={72} rounded="card" />
      <div className="grid gap-1 min-w-0">
        <h3 className="font-semibold text-lg leading-tight">
          <Link href={`/p/${card.id}`} className="text-ink no-underline hover:underline after:absolute after:inset-0 after:rounded-[14px]">
            {card.name}, {card.age}
          </Link>
        </h3>
        {place && <p className="text-muted">{place}</p>}
        {facts && <p className="text-sm">{facts}</p>}
      </div>
    </li>
  );
}
