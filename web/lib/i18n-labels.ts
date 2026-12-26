// Labels built with a translate function. No dictionary here, so client components can use these
// with the few strings they were given (lib/i18n-client.ts). The server re-exports them from i18n-dict.
import type { Key } from "./i18n-dict";

type T = (key: Key, vars?: Record<string, string | number>) => string;

/** Marital status in the words that fit the person (Hindi has one word for a widow and one for a widower). */
export function maritalLabel(t: T, status: string | null | undefined, gender: "male" | "female" | null | undefined): string | null {
  return status === "widowed" && gender ? t(gender === "female" ? "opt.widowedF" : "opt.widowedM") : optLabel(t, status);
}

/** Label for a stored option value (marital status, diet, family, manglik). */
export function optLabel(t: T, value: string | null | undefined): string | null {
  return value ? t(`opt.${value}` as Key) : null;
}

/** Religion name in the reader's language (stored value stays English). */
export function relLabel(t: T, value: string | null | undefined): string | null {
  return value ? t(`rel.${value}` as Key) ?? value : null;
}

/** "5 ft 5 in (165 cm)" / "5 फ़ुट 5 इंच (165 cm)". */
export function heightText(t: T, cm: number | null | undefined, withCm = true): string | null {
  if (!cm) return null;
  const totalIn = Math.round(cm / 2.54);
  // No-break spaces: "5 ft 4 in" never splits across lines on small cards.
  const ftIn = t("p.ftIn", { ft: Math.floor(totalIn / 12), in: totalIn % 12 }).replace(/ /g, "\u00a0");
  return withCm ? `${ftIn} (${cm} cm)` : ftIn;
}

export function incomeText(t: T, lakh: number | null | undefined): string | null {
  if (lakh == null) return null;
  if (lakh >= 100) return t("p.crore", { n: (lakh / 100).toFixed(lakh % 100 ? 1 : 0) });
  return t("p.lakh", { n: lakh });
}

/** "2 brothers, 1 sister", "No brothers or sisters", or null when neither count was given. */
export function siblingsText(t: T, brothers: number | null | undefined, sisters: number | null | undefined): string | null {
  if (brothers == null && sisters == null) return null;
  if (!brothers && !sisters) return t("p.noSib");
  const parts: string[] = [];
  if (brothers) parts.push(brothers === 1 ? t("p.bro1") : t("p.broN", { n: brothers }));
  if (sisters) parts.push(sisters === 1 ? t("p.sis1") : t("p.sisN", { n: sisters }));
  return parts.join(", ");
}

/** "Profile created by her parent", or null when the person made it themself. */
export function managedText(t: T, by: string | null | undefined, gender: "male" | "female"): string | null {
  if (!by || by === "self") return null;
  return t(`by.${gender === "male" ? "his" : "her"}.${by}` as Key) ?? null;
}

/** Joins missing-field labels: "city, state and a photo". */
export function listText(t: T, keys: readonly string[]): string {
  return keys.map((k) => t(`miss.${k}` as Key)).join(", ");
}
