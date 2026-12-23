import type { Key, Lang } from "./i18n-dict";
import { cityText } from "./words";
import { tongueText } from "./tongues";

/** What two matched people should ask each other early, worked out from where their profiles differ. No AI, nothing stored. */
type Side = {
  city: string | null; religion: string | null; mother_tongue: string | null; diet: string | null; family_type: string | null;
  smokes?: string | null; drinks?: string | null; moves?: string | null;
  prompts?: { q: string; a: string }[] | null;
};
export type TalkPoint = { key: Key; vars?: Record<string, string> };

const norm = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();
const differ = (a: string | null, b: string | null) => !!norm(a) && !!norm(b) && norm(a) !== norm(b);
/** Meat or no meat: the one food question that decides a kitchen. */
const eatsMeat = (d: string | null) => d === "non_veg";
const noMeat = (d: string | null) => d === "veg" || d === "vegan";

/** One says no, the other says sometimes or yes. A blank is not an answer. */
const habit = (a?: string | null, b?: string | null) => !!a && !!b && (a === "no") !== (b === "no");

export function talkPoints(me: Side, them: Side, lang: Lang, max = 6): TalkPoint[] {
  const out: TalkPoint[] = [];
  // Something easy first: their own words, if they are short enough to say aloud.
  const line = (them.prompts ?? []).map((p) => p.a.trim()).filter((a) => a.length > 8).sort((a, b) => a.length - b.length)[0];
  if (line && line.length <= 110) out.push({ key: "tk.quote", vars: { x: line.replace(/[.।\s]+$/, "") } });
  // Then what will need an answer, because the two of you differ.
  if (differ(me.city, them.city) && me.moves === "no" && them.moves === "no") out.push({ key: "tk.stay" });
  else if (differ(me.city, them.city)) out.push({ key: "tk.city", vars: { a: cityText(lang, me.city) ?? me.city!, b: cityText(lang, them.city) ?? them.city! } });
  if (differ(me.religion, them.religion)) out.push({ key: "tk.faith" });
  if ((eatsMeat(me.diet) && noMeat(them.diet)) || (noMeat(me.diet) && eatsMeat(them.diet))) out.push({ key: "tk.food" });
  if (habit(me.smokes, them.smokes) || habit(me.drinks, them.drinks)) out.push({ key: "tk.habits" });
  if (differ(me.family_type, them.family_type)) out.push({ key: "tk.home" });
  if (differ(me.mother_tongue, them.mother_tongue)) out.push({ key: "tk.tongue", vars: { a: tongueText(lang, me.mother_tongue) ?? me.mother_tongue!, b: tongueText(lang, them.mother_tongue) ?? them.mother_tongue! } });
  // And what every couple should ask, whoever they are. The wedding question always stays: it is where dowry is refused.
  const rest: TalkPoint[] = [{ key: "tk.work" }, { key: "tk.parents" }, { key: "tk.children" }, { key: "tk.money" }];
  return [...out, ...rest].slice(0, max - 1).concat({ key: "tk.wedding" });
}
