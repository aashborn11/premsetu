import type { AwayMatch } from "@/lib/data";
import type { T } from "@/lib/i18n-dict";

/** Under a list of people: who is missing from it for now, so nobody just disappears. */
export function AwayNote({ people, t }: { people: AwayMatch[]; t: T }) {
  if (!people.length) return null;
  return <p className="text-sm text-muted [overflow-wrap:anywhere]">{t("aw.note", { names: people.map((p) => p.name).join(", ") })}</p>;
}
