import type { T } from "@/lib/i18n-dict";

// "Active today" / "this week" / "in the last 2 weeks". Only members ever get a number here
// (the database returns null to everyone else), and never an exact time.
export function ActiveBadge({ days, t, className = "" }: { days: number | null | undefined; t: T; className?: string }) {
  if (days == null) return null;
  const label = days === 0 ? t("act.today") : days <= 7 ? t("act.week") : t("act.twoWeeks");
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm text-ok ${className}`}>
      <span aria-hidden="true" className={`size-2 rounded-full ${days <= 7 ? "bg-ok" : "bg-line-strong"}`} />
      {label}
    </span>
  );
}
