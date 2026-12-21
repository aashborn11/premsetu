import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { translator, type Lang } from "./i18n-dict";

/** The reader's chosen language: the `lang` cookie once they have picked one, else Hindi when
 *  their phone's first language is Hindi, else English. */
export const getLang = cache(async (): Promise<Lang> => {
  const v = (await cookies()).get("lang")?.value;
  if (v === "hi" || v === "en") return v;
  return firstLang((await headers()).get("accept-language")) === "hi" ? "hi" : "en";
});

/** The first language in an Accept-Language header, e.g. "hi-IN,hi;q=0.9,en;q=0.8" gives "hi". */
export function firstLang(h: string | null): string {
  const first = (h ?? "").split(",")[0]?.trim().split(";")[0]?.toLowerCase() ?? "";
  return first.split("-")[0] ?? "";
}

export async function getT() {
  return translator(await getLang());
}
