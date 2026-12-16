import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { translator, type Lang } from "./i18n-dict";

/** The reader's chosen language, from the `lang` cookie. English by default. */
export const getLang = cache(async (): Promise<Lang> => {
  const v = (await cookies()).get("lang")?.value;
  return v === "hi" ? "hi" : "en";
});

export async function getT() {
  return translator(await getLang());
}
