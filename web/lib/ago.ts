import type { T } from "./i18n-dict";

/** How long ago, in plain words: "5 hours ago", "Yesterday", "2 days ago". */
export function ago(t: T, iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return t("ago.now");
  const h = Math.round(mins / 60);
  if (h < 24) return h === 1 ? t("ago.hour") : t("ago.hours", { n: h });
  const d = Math.round(h / 24);
  return d === 1 ? t("ago.day") : t("ago.days", { n: d });
}

/** Whole days from now until a date (0 or less once it has passed). */
export function daysUntil(iso: string) {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

/** Whole days since a date. */
export function daysSince(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}
