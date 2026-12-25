import type { T } from "../i18n-dict";
import type { Mangal } from "./koota";

/** Mangal dosha for the two of you in one plain line: the card, the report and the kundali page all say the same. */
export function mangalPair(t: T, me: Mangal, them: Mangal, name: string): string {
  if (me === "no" && them === "no") return t("gm.mNone");
  if (me !== "no" && them !== "no") return me === "yes" && them === "yes" ? t("gm.mBoth") : me === "mild" && them === "mild" ? t("gm.mBothMild") : t(me === "mild" ? "gm.mMildYes" : "gm.mYesMild", { name });
  return me !== "no" ? t(me === "mild" ? "gm.mYouMild" : "gm.mYou", { name }) : t(them === "mild" ? "gm.mThemMild" : "gm.mThem", { name });
}

/** The family's own answer on the profile when the chart says otherwise (a mild dosha fits either answer). */
export const mangalClash = (said: string | null | undefined, chart: Mangal): "yes" | "no" | null =>
  said === "yes" && chart === "no" ? "yes" : said === "no" && chart === "yes" ? "no" : null;
