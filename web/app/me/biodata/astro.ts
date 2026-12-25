import "server-only";
import { myBirth, kundaliFor } from "@/lib/astro/store";
import { nakshatraName, signName } from "@/lib/astro/names";
import type { BioAstro } from "./groups";

/** Rashi, nakshatra, birth time and place for your own biodata (the last two show only when you switch them on), in the page's language. Null without birth details. */
export async function bioAstro(uid: string, lang: string): Promise<BioAstro> {
  const b = await myBirth(uid);
  const k = b?.place ? kundaliFor(b.dob, b) : null;
  if (!k) return null;
  const city = lang === "hi" ? k.city.hi : k.city.name;
  const at = b!.time ? new Date(`2000-01-01T${b!.time}:00Z`).toLocaleTimeString(lang === "hi" ? "hi-IN" : "en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" }) : null;
  return { rashi: signName(k.moonSign, lang), nakshatra: `${nakshatraName(k.nakshatra, lang)}`, time: at, place: city };
}
