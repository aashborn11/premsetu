import Image from "next/image";

/** The small round pictures drawn by scripts/art (public/art/scenes/mark-*.webp). Decoration: the words beside them say it all. */
export type MarkName =
  | "checked" | "private" | "families" | "everyone" | "letter" | "sent" | "saved" | "search" | "bell" | "match"
  | "prefs" | "suggest" | "safe" | "online" | "office" | "camp" | "guna" | "key" | "papers" | "talk" | "silver" | "gold" | "sathi";

export function Mark({ name, className = "size-24", eager = false }: { name: MarkName; className?: string; eager?: boolean }) {
  return <Image src={`/art/scenes/mark-${name}.webp`} alt="" width={176} height={176} loading={eager ? "eager" : "lazy"} className={`shrink-0 select-none ${className}`} />;
}
