import type { NeededField, Profile } from "./data";

// The guided first profile (/me/start): one question to a screen, in the order a family talks. Each screen saves by
// itself, so a phone call in the middle loses nothing. The full editor (/me/edit) stays for changing things later.

export const STEPS = ["body", "faith", "home", "work", "family", "habits", "about", "photo"] as const;
export type Step = (typeof STEPS)[number];
export const isStep = (s: unknown): s is Step => STEPS.includes(s as Step);

/** The form fields each screen may change. Everything else keeps what is already saved. */
export const STEP_FIELDS: Record<Step, readonly string[]> = {
  body: ["heightCm", "maritalStatus"], faith: ["religion", "motherTongue", "community"], home: ["city", "state", "moves"],
  work: ["education", "profession", "annualIncomeLakh"], family: ["familyType", "fatherWork", "motherWork", "brothers", "sisters"],
  habits: ["diet", "smokes", "drinks"], about: ["about"], photo: [],
};

/** What a profile cannot go live without, as [form field, column], by screen. */
export const STEP_NEEDS: Partial<Record<Step, readonly (readonly [string, NeededField])[]>> = {
  body: [["heightCm", "height_cm"]], faith: [["religion", "religion"], ["motherTongue", "mother_tongue"]],
  home: [["city", "city"], ["state", "state"]], work: [["education", "education"], ["profession", "profession"]],
  about: [["about", "about"]], photo: [["photo", "photo_path"]],
};

export const nextStep = (s: Step): Step | "done" => STEPS[STEPS.indexOf(s) + 1] ?? "done";
export const prevStep = (s: Step): Step | null => STEPS[STEPS.indexOf(s) - 1] ?? null;
/** The screen that holds a missing column. */
export const stepOf = (f: NeededField): Step => STEPS.find((s) => STEP_NEEDS[s]?.some(([, col]) => col === f)) ?? "body";

/** Where to pick up again: the first screen with something still needed, or the last page. */
export function resumeAt(missing: readonly NeededField[]): Step | "done" {
  return STEPS.find((s) => STEP_NEEDS[s]?.some(([, col]) => missing.includes(col))) ?? "done";
}

/** A saved profile as the strings the profile form (and its checks) work with. */
export function profileValues(p: Profile & { phone: string | null }): Record<string, string> {
  const str = (x: unknown) => (x == null ? "" : String(x));
  return {
    fullName: p.full_name, managedBy: p.managed_by, phone: str(p.phone).replace(/^\+91/, ""), maritalStatus: p.marital_status,
    heightCm: str(p.height_cm), religion: str(p.religion), community: str(p.community), motherTongue: str(p.mother_tongue),
    familyType: str(p.family_type), fatherWork: str(p.father_work), motherWork: str(p.mother_work),
    brothers: str(p.brothers), sisters: str(p.sisters), diet: str(p.diet), manglik: str(p.manglik), smokes: str(p.smokes), drinks: str(p.drinks), moves: str(p.moves), city: str(p.city), state: str(p.state),
    education: str(p.education), profession: str(p.profession), annualIncomeLakh: str(p.annual_income_lakh), about: str(p.about),
  };
}
