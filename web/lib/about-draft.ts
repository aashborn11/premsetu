import type { Profile } from "./data";
import { cityText, workText } from "./words";

// "Write a first draft for me": a few plain sentences made only from what the family has already told us. No AI, nothing
// invented: whatever was skipped is left out, and the family changes the words before anyone reads them.

export type DraftFacts = Pick<Profile, "full_name" | "gender" | "managed_by" | "city" | "education" | "profession" | "family_type" | "father_work" | "mother_work" | "brothers" | "sisters" | "diet">;

const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const NUM_HI = ["", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ"];
/** "Software engineer" → "software engineer", but "HR manager" and "IAS officer" keep their capitals. */
const low = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0]!.toLowerCase() + s.slice(1) : s);
const an = (s: string) => (/^(?:[aeio]|u(?!ni|s)|HR\b|MBBS)/i.test(s) ? "an" : "a");
const count = (n: number, one: string, many: string) => `${NUM[n] ?? n} ${n === 1 ? one : many}`;

/** "My father is a retired teacher" / "My father runs a hardware shop" / "I work as a teacher". */
function does(who: string, be: "is" | "am", job: string): string {
  const j = job.trim();
  if (/^runs?\b/i.test(j)) return `${who} ${be === "am" ? "run" : "runs"} ${j.replace(/^runs?\s+/i, "")}`;
  if (/^retired\b/i.test(j) && !/(officer|teacher|professor|engineer|doctor|clerk|manager|banker|lawyer)/i.test(j)) return `${who} ${be} ${low(j)}`;
  if (/^not working$/i.test(j)) return `${who} ${be} not working at the moment`;
  if (/^works? from home$/i.test(j)) return `${who} ${be === "am" ? "work" : "works"} from home`;
  if (/^preparing for /i.test(j)) return `${who} ${be} ${low(j)}`;
  if (/^merchant navy$/i.test(j)) return `${who} ${be} in the merchant navy`;
  if (/^cabin crew$/i.test(j)) return `${who} ${be} cabin crew`;
  if (/^call cent(re|er) work$/i.test(j)) return `${who} ${be === "am" ? "work" : "works"} in a call centre`;
  if (/^private job$/i.test(j)) return `${who} ${be === "am" ? "have" : "has"} a private job`;
  if (/business$/i.test(j)) return `${who} ${be === "am" ? "have" : "has"} ${an(j)} ${low(j)}`;
  if (/^(government|railway) employee$/i.test(j)) return `${who} ${be === "am" ? "work" : "works"} for the ${/^g/i.test(j) ? "government" : "railways"}`;
  return `${who} ${be} ${an(j)} ${low(j)}`;
}

export function aboutDraft(lang: "en" | "hi", p: DraftFacts): string {
  const self = !p.managed_by || p.managed_by === "self";
  const first = p.full_name.trim().split(/\s+/)[0] ?? "";
  const man = p.gender === "male";
  const out: string[] = [];

  if (lang === "hi") {
    const who = self ? "मैं" : first;
    const am = self ? "हूँ" : "हैं";
    if (p.city) out.push(`${who} ${cityText("hi", p.city)} में ${man ? (self ? "रहता" : "रहते") : "रहती"} ${am}।`);
    if (p.profession && !/^runs?\b|business$|^business owner|not working|^works? from home|^preparing for |^merchant navy|^cabin crew|^call cent|^private job/i.test(p.profession)) out.push(`${/^(homemaker|student|retired\b.*)$/i.test(p.profession) ? "" : "पेशे से "}${workText("hi", p.profession, p.gender)} ${am}।`);
    if (p.education) out.push(`${self ? "मेरी" : "उनकी"} पढ़ाई: ${p.education}।`);
    if (p.family_type) out.push(p.family_type === "joint" ? "हमारा संयुक्त परिवार है।" : "हमारा छोटा, एकल परिवार है।");
    const sib = [p.brothers ? `${NUM_HI[p.brothers] ?? p.brothers} भाई` : "", p.sisters ? `${NUM_HI[p.sisters] ?? p.sisters} बहन` : ""].filter(Boolean).join(" और ");
    if (sib) out.push(`घर में ${sib} ${(p.brothers ?? 0) + (p.sisters ?? 0) > 1 ? "हैं" : "है"}।`);
    if (p.diet === "veg") out.push(`${self ? "मैं" : "वे"} शाकाहारी ${am}।`);
    return out.join(" ");
  }

  const [He, His] = self ? ["I", "My"] : man ? ["He", "His"] : ["She", "Her"];
  const name = self ? "I" : first;
  if (p.city) out.push(`${name} live${self ? "" : "s"} in ${p.city}.`);
  if (p.profession) out.push(`${does(p.city ? He! : name, self ? "am" : "is", p.profession)}.`);
  if (p.education) out.push(`${out.length ? He : name} studied ${p.education}.`);
  const sib = [p.brothers ? count(p.brothers, "brother", "brothers") : "", p.sisters ? count(p.sisters, "sister", "sisters") : ""].filter(Boolean).join(" and ");
  if (p.family_type) out.push(`We are a ${p.family_type === "joint" ? "joint" : "small, nuclear"} family${sib ? `, with ${sib}` : ""}.`);
  else if (sib) out.push(`${out.length ? He : name} ${self ? "have" : "has"} ${sib}.`);
  const parents = [p.father_work ? does(`${His} father`, "is", p.father_work) : "", p.mother_work ? does(`${p.father_work ? His!.toLowerCase() : His} mother`, "is", p.mother_work) : ""].filter(Boolean);
  if (parents.length) out.push(`${parents.join(" and ")}.`);
  if (p.diet === "veg" || p.diet === "vegan") out.push(`${out.length ? He : name} ${self ? "am" : "is"} ${p.diet === "veg" ? "vegetarian" : "vegan"}.`);
  return out.join(" ");
}
