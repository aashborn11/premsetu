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

export const RELIGIONS = ["Hindu", "Muslim", "Sikh", "Christian", "Jain", "Buddhist", "Parsi", "Jewish", "No religion", "Other"] as const;

export const STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
] as const;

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

/** "Pune, Maharashtra"; just "Chandigarh" or "Delhi" when the city and the state have the same name. */
export function placeText(city?: string | null, state?: string | null): string {
  const c = city?.trim() || "", s = state?.trim() || "";
  if (c && s && c.toLowerCase() === s.toLowerCase()) return c;
  return [c, s].filter(Boolean).join(", ");
}
