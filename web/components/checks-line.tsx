import Link from "next/link";
import { BadgeCheck, ScanSearch } from "lucide-react";
import { BUSINESS } from "@/lib/business";
import type { T } from "@/lib/i18n-dict";
import { NEEDED_CHECKS, type CheckKind } from "@/lib/team-words";

/** The tick beside a name: only when the team has done every check it promises. Nothing at all otherwise. */
export function CheckedTick({ on, size, className, t }: { on: boolean | undefined; size: number; className?: string; t: T }) {
  return on && BUSINESS.idChecks ? <BadgeCheck size={size} className={`text-rose shrink-0 ${className ?? ""}`} aria-label={t("sc.checked")} role="img" /> : null;
}

/** One plain line on a profile: what our team has checked about this person, and what it has not yet. */
export function ChecksLine({ done, t }: { done: string[]; t: T }) {
  const name = (k: CheckKind) => t(`ck.${k}` as Parameters<typeof t>[0]);
  const got = NEEDED_CHECKS.filter((k) => done.includes(k)), left = NEEDED_CHECKS.filter((k) => !done.includes(k));
  const all = NEEDED_CHECKS.length > 0 && !left.length;
  const Icon = all ? BadgeCheck : ScanSearch;
  return (
    <p className={`flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm ${all ? "bg-ok-soft text-ok" : "bg-sunken text-ink"}`}>
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>
        {!NEEDED_CHECKS.length ? t("ck.read") : all ? t("ck.all") : got.length ? t("ck.some", { done: got.map(name).join(", "), left: left.map(name).join(", ") }) : t("ck.none")}
        {NEEDED_CHECKS.length > 0 && done.includes("visit") && <> {t("ck.visited")}</>}
        {" "}<Link href="/verified" className="font-semibold text-inherit whitespace-nowrap">{t("ck.how")}</Link>
      </span>
    </p>
  );
}
