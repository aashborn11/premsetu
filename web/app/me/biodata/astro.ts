import "server-only";
import { myBirth, kundaliFor } from "@/lib/astro/store";
import { nakshatraName, signName } from "@/lib/astro/names";
import type { BioAstro } from "./groups";

/** Rashi and nakshatra for your own biodata, in the page's language. Null without birth details. */
export async function bioAstro(uid: string, lang: string): Promise<BioAstro> {
  const b = await myBirth(uid);
  const k = b?.place ? kundaliFor(b.dob, b) : null;
  if (!k) return null;
  return { rashi: signName(k.moonSign, lang), nakshatra: `${nakshatraName(k.nakshatra, lang)}` };
}
