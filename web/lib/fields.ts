// Field options and helpers shared by forms, filters and profile pages.
// Values match the database enums exactly; labels are what people read.

export const GENDERS = [
  { value: "male", label: "Man" },
  { value: "female", label: "Woman" },
] as const;

export const MARITAL = [
  { value: "never_married", label: "Never married" },
  { value: "divorced", label: "Divorced" },
  { value: "widowed", label: "Widowed" },
  { value: "awaiting_divorce", label: "Awaiting divorce" },
] as const;

export const DIETS = [
  { value: "veg", label: "Vegetarian" },
  { value: "non_veg", label: "Non-vegetarian" },
  { value: "eggetarian", label: "Eggetarian" },
  { value: "vegan", label: "Vegan" },
] as const;

export const FAMILY = [
  { value: "nuclear", label: "Nuclear family" },
  { value: "joint", label: "Joint family" },
] as const;

export const MANGLIK = [
  { value: "yes", label: "Manglik" },
  { value: "no", label: "Not manglik" },
  { value: "dont_know", label: "Don't know" },
] as const;

export const HABITS = ["no", "sometimes", "yes"] as const;
export const MOVES = ["yes", "maybe", "no"] as const;

export const RELIGIONS = ["Hindu", "Muslim", "Sikh", "Christian", "Jain", "Buddhist", "Parsi", "Jewish", "No religion", "Other"] as const;

export const STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
] as const;

/** Hindi names for the states, for labels only (the stored value stays the English name). */
const STATE_HI: Record<(typeof STATES)[number], string> = {
  "Andaman and Nicobar Islands": "अंडमान और निकोबार द्वीप समूह", "Andhra Pradesh": "आंध्र प्रदेश", "Arunachal Pradesh": "अरुणाचल प्रदेश",
  Assam: "असम", Bihar: "बिहार", Chandigarh: "चंडीगढ़", Chhattisgarh: "छत्तीसगढ़",
  "Dadra and Nagar Haveli and Daman and Diu": "दादरा और नगर हवेली और दमन और दीव", Delhi: "दिल्ली", Goa: "गोवा", Gujarat: "गुजरात",
  Haryana: "हरियाणा", "Himachal Pradesh": "हिमाचल प्रदेश", "Jammu and Kashmir": "जम्मू और कश्मीर", Jharkhand: "झारखंड",
  Karnataka: "कर्नाटक", Kerala: "केरल", Ladakh: "लद्दाख", Lakshadweep: "लक्षद्वीप", "Madhya Pradesh": "मध्य प्रदेश",
  Maharashtra: "महाराष्ट्र", Manipur: "मणिपुर", Meghalaya: "मेघालय", Mizoram: "मिज़ोरम", Nagaland: "नागालैंड", Odisha: "ओडिशा",
  Puducherry: "पुदुचेरी", Punjab: "पंजाब", Rajasthan: "राजस्थान", Sikkim: "सिक्किम", "Tamil Nadu": "तमिलनाडु",
  Telangana: "तेलंगाना", Tripura: "त्रिपुरा", "Uttar Pradesh": "उत्तर प्रदेश", Uttarakhand: "उत्तराखंड", "West Bengal": "पश्चिम बंगाल",
};
export function stateLabel(lang: "en" | "hi", s: string): string {
  return lang === "hi" ? (STATE_HI as Record<string, string>)[s] ?? s : s;
}
export const stateOptions = (lang: "en" | "hi") => STATES.map((s) => ({ value: s, label: stateLabel(lang, s) }));

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

/** Legal minimum age to marry in India. */
export const MIN_AGE = { male: 21, female: 18 } as const;

export function label<T extends readonly { value: string; label: string }[]>(list: T, value: string | null | undefined) {
  return list.find((o) => o.value === value)?.label ?? null;
}

export function ageOn(dob: string | Date, today = new Date()): number {
  const d = typeof dob === "string" ? new Date(`${dob}T00:00:00Z`) : dob;
  let age = today.getUTCFullYear() - d.getUTCFullYear();
  const m = today.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && today.getUTCDate() < d.getUTCDate())) age--;
  return age;
}

export function heightLabel(cm: number | null | undefined): string | null {
  if (!cm) return null;
  const totalIn = Math.round(cm / 2.54);
  return `${Math.floor(totalIn / 12)} ft ${totalIn % 12} in (${cm} cm)`;
}

export function incomeLabel(lakh: number | null | undefined): string | null {
  if (lakh == null) return null;
  if (lakh >= 100) return `₹${(lakh / 100).toFixed(lakh % 100 ? 1 : 0)} crore a year`;
  return `₹${lakh} lakh a year`;
}

export function rupees(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

/** "+919876500001" → "+91 98765 00001". Other countries are shown as stored. */
export function phoneLabel(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const m = /^\+91(\d{5})(\d{5})$/.exec(phone);
  return m ? `+91 ${m[1]} ${m[2]}` : phone;
}

/** For a heading that holds a name: a very long one is set a size smaller, so "Thiruvenkatasubramanian" stays on a phone. */
export function nameProps(name: string): { "data-name": string; className?: string } {
  return { "data-name": "", className: name.split(/[\s-]+/).some((w) => w.length > 13) ? "name-long" : undefined };
}

/** A WhatsApp chat link with a first message typed in (the person still presses send). Indian
 *  numbers without a country code get +91. Only ever built for numbers the viewer may already see. */
export function whatsappLink(phone: string, text: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) digits = "91" + digits;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const MANAGED_BY = [
  { value: "self", label: "Myself" },
  { value: "parent", label: "A parent" },
  { value: "sibling", label: "A brother or sister" },
  { value: "relative", label: "A relative" },
  { value: "friend", label: "A friend" },
] as const;

/** The first question at sign-up, in the words a family uses. Most answers already say who creates the profile and whether
 *  it is for a man or a woman; the last three leave that to the next question. */
export const PROFILE_FOR = {
  self: { managedBy: "self", gender: null }, son: { managedBy: "parent", gender: "male" }, daughter: { managedBy: "parent", gender: "female" },
  brother: { managedBy: "sibling", gender: "male" }, sister: { managedBy: "sibling", gender: "female" },
  relative: { managedBy: "relative", gender: null }, friend: { managedBy: "friend", gender: null },
} as const;
export type ProfileFor = keyof typeof PROFILE_FOR;

/** "Profile created by her parent", or null when the person made it themself. */
export function managedLabel(by: string | null | undefined, gender: "male" | "female"): string | null {
  const their = gender === "male" ? "his" : "her";
  const who: Record<string, string> = { parent: "parent", sibling: "brother or sister", relative: "relative", friend: "friend" };
  return by && who[by] ? `Profile created by ${their} ${who[by]}` : null;
}

/** Profile prompt questions (ids; the text is `pq.<id>` in i18n). The DB check lists the same ids. */
export const PROMPT_IDS = ["sunday", "family", "values", "food", "laugh", "looking"] as const;
export type PromptId = (typeof PROMPT_IDS)[number];
export type Prompt = { q: PromptId; a: string };
export const MAX_PROMPTS = 3;
/** Hindi verbs written for both ("सकता/सकती") in the form that fits the person who is speaking. English has none, so it stays as it is. */
export const forGender = (text: string, gender: string) => text.replace(/([\p{Script=Devanagari}]+)\/([\p{Script=Devanagari}]+)/gu, gender === "female" ? "$2" : "$1");

/** One-tap reasons for a report; the words are what the team reads in Admin. */
export const REPORT_KINDS = { fake: "Fake photo or profile", money: "Asked for money", rude: "Rude or unwanted messages", wrong: "Wrong details", married: "Already married", other: "Something else" } as const;
export type ReportKind = keyof typeof REPORT_KINDS;

/** Studies most families name, as one-tap answers and suggestions. */
export const STUDIES = ["12th", "Diploma", "B.A.", "B.Com", "B.Sc", "B.Tech", "B.Ed", "MBBS", "LLB", "CA", "M.A.", "M.Sc", "M.Tech", "MBA", "PhD"];

/** "Earns at least", in lakh rupees a year. */
export const MIN_INCOMES = [3, 5, 8, 10, 15, 20, 30, 50];
