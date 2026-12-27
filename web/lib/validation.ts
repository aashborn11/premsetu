import { REPORT_KINDS, type ReportKind } from "./fields";
import { cleanCity, cleanCommunity, cleanWork, searchWork } from "./words";
import { cleanTongue } from "./tongues";
import { z } from "zod";
import { env } from "./env";
import { hasContactDetails } from "./contact-check";
import { isCommonPassword } from "./common-password";
export { isCommonPassword };
import { ageOn, MIN_AGE, PROFILE_FOR, type ProfileFor, PROMPT_IDS, RELIGIONS, STATES, type Prompt, type PromptId } from "./fields";

// Every form is checked here on the server before anything touches the database.
// The database has its own checks too (enums, lengths, legal age), so a bypass of
// this file still cannot store bad data.

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  trimmed(max).transform((v) => (v === "" ? null : v)).nullable().optional();
const optionalEnum = <T extends [string, ...string[]]>(values: T) =>
  z.union([z.enum(values), z.literal("")]).transform((v) => (v === "" ? null : v)).optional();

const NO_CONTACT = "Please remove phone numbers, emails and social media handles. Contact details are shared only after a mutual match.";
/** Short public text fields: same contact check as the long ones, so a number cannot hide in a name or job title. */
const shortText = (max: number) => optionalText(max).refine((t) => !t || !hasContactDetails(t), { message: NO_CONTACT });


export const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[a-z]/, "Add a lowercase letter.")
  .regex(/[A-Z]/, "Add a capital letter.")
  .regex(/[0-9]/, "Add a number.")
  .refine((v) => !isCommonPassword(v), "This password is too easy to guess. Try a few words you will remember.");


const SAMPLE_PHONE = /^(?:\+91)?00000\d{5}$/;

export const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s().-]/g, ""))
  // The ways people write an Indian mobile number: 98765 43210, 098765 43210, 91 98765 43210, +91 98765 43210.
  // All are stored one way, or call and WhatsApp links would break. Other countries need their + and code.
  .transform((v) => v.replace(/^(?:\+91|0091|91|0)?([6-9]\d{9})$/, "+91$1"))
  // Sample people have numbers that cannot exist (+91 00000 …) and must be able to save their profile on the demo and in tests; never on the real site.
  .transform((v) => (SAMPLE_PHONE.test(v) && env().PREMSETU_MODE === "local" ? "+91" + v.slice(-10) : v))
  .pipe(z.string().refine((v) => /^\+(?:91[6-9]\d{9}|(?!91)[1-9]\d{8,14})$/.test(v) || (SAMPLE_PHONE.test(v) && env().PREMSETU_MODE === "local"), "Enter a 10-digit mobile number."));

const dateParts = z.object({
  dobDay: z.coerce.number().int().min(1).max(31),
  dobMonth: z.coerce.number().int().min(1).max(12),
  dobYear: z.coerce.number().int().min(1940).max(new Date().getFullYear()),
});

/** "My son" already says a man: the answer to the next question is filled in, with or without JavaScript. */
const fillGender = (raw: unknown) => {
  const v = raw as Record<string, unknown> | null;
  const g = v && typeof v.who === "string" && Object.hasOwn(PROFILE_FOR, v.who) ? PROFILE_FOR[v.who as ProfileFor].gender : null;
  return g ? { ...v, gender: g } : raw;
};

export const registerSchema = z
  .preprocess(fillGender, z.object({
    fullName: trimmed(80).min(2, "Enter your full name.").refine((t) => !hasContactDetails(t), { message: NO_CONTACT }),
    email: z.string().trim().toLowerCase().email("Enter a valid email address."),
    password,
    phone,
    who: z.enum(Object.keys(PROFILE_FOR) as [ProfileFor, ...ProfileFor[]], { message: "Choose who this profile is for." }),
    gender: z.enum(["male", "female"], { message: "Say if this profile is for a man or a woman." }),
    seeking: z.enum(["male", "female"], { message: "Choose who you are looking for." }),
    consentTerms: z.literal("on", { message: "Agree to the Terms and Privacy Policy to continue." }),
    consentData: z.literal("on", { message: "Agree to how your details are shown to continue." }),
  }))
  .and(dateParts)
  .transform((v, ctx) => {
    const iso = `${v.dobYear}-${String(v.dobMonth).padStart(2, "0")}-${String(v.dobDay).padStart(2, "0")}`;
    const d = new Date(`${iso}T00:00:00Z`);
    if (Number.isNaN(d.getTime()) || d.getUTCDate() !== v.dobDay) {
      ctx.addIssue({ code: "custom", path: ["dobDay"], message: "That date doesn't exist." });
      return z.NEVER;
    }
    const min = MIN_AGE[v.gender];
    if (ageOn(iso) < min) {
      ctx.addIssue({
        code: "custom",
        path: ["dobYear"],
        message: `${v.gender === "male" ? "Men" : "Women"} must be at least ${min} to marry in India.`,
      });
      return z.NEVER;
    }
    return { ...v, managedBy: PROFILE_FOR[v.who].managedBy, dateOfBirth: iso };
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const profileSchema = z.object({
  fullName: trimmed(80).min(2, "Enter your full name.").refine((t) => !hasContactDetails(t), { message: NO_CONTACT }),
  religion: z.union([z.enum(RELIGIONS), z.literal("")]).transform((v) => v || null),
  community: shortText(60).transform((v) => (v ? cleanCommunity(v) : v)),
  motherTongue: shortText(40).transform((v) => (v ? cleanTongue(v) : v)),
  city: shortText(60).transform((v) => (v ? cleanCity(v) : v)),
  state: z.union([z.enum(STATES), z.literal("")]).transform((v) => v || null),
  education: shortText(80),
  profession: shortText(80).transform((v) => (v ? cleanWork(v) : v)),
  annualIncomeLakh: z
    .union([z.literal(""), z.coerce.number().int().min(0).max(10000)])
    .transform((v) => (v === "" ? null : v)),
  heightCm: z
    .union([z.literal(""), z.coerce.number().int().min(120, "Height looks too low.").max(230, "Height looks too high.")])
    .transform((v) => (v === "" ? null : v)),
  maritalStatus: z.enum(["never_married", "divorced", "widowed", "awaiting_divorce"], { message: "Choose an option." }),
  diet: optionalEnum(["veg", "non_veg", "eggetarian", "vegan"]),
  familyType: optionalEnum(["nuclear", "joint"]),
  fatherWork: shortText(60).transform((v) => (v ? cleanWork(v) : v)),
  motherWork: shortText(60).transform((v) => (v ? cleanWork(v) : v)),
  brothers: z.union([z.literal(""), z.coerce.number().int().min(0).max(9)]).transform((v) => (v === "" ? null : v)).optional(),
  sisters: z.union([z.literal(""), z.coerce.number().int().min(0).max(9)]).transform((v) => (v === "" ? null : v)).optional(),
  manglik: optionalEnum(["yes", "no", "dont_know"]),
  smokes: optionalEnum(["no", "sometimes", "yes"]),
  drinks: optionalEnum(["no", "sometimes", "yes"]),
  moves: optionalEnum(["yes", "maybe", "no"]),
  managedBy: z.enum(["self", "parent", "sibling", "relative", "friend"]).catch("self"),
  about: optionalText(1200).refine((t) => !t || !hasContactDetails(t), {
    message: "Please remove phone numbers, emails and social media handles. Contact details are shared only after a mutual match.",
  }),
  phone,
});

/** Profile prompts: fields q0/a0 … q2/a2. A slot with neither is skipped. */
export const promptsSchema = z
  .object(Object.fromEntries([0, 1, 2].flatMap((i) => [
    [`q${i}`, z.union([z.enum(PROMPT_IDS), z.literal("")]).catch("")],
    [`a${i}`, z.string().trim().max(200, "Keep each answer under 200 characters.").catch("")],
  ])) as Record<string, z.ZodType<string>>)
  .transform((v, ctx) => {
    const out: Prompt[] = [];
    for (const i of [0, 1, 2]) {
      const q = v[`q${i}`] as PromptId | "";
      const a = v[`a${i}`] ?? "";
      if (!q && !a) continue;
      if (!q) { ctx.addIssue({ code: "custom", path: [`q${i}`], message: "Pick a question for this answer." }); continue; }
      if (!a) { ctx.addIssue({ code: "custom", path: [`a${i}`], message: "Write an answer, or clear the question." }); continue; }
      if (out.some((p) => p.q === q)) { ctx.addIssue({ code: "custom", path: [`q${i}`], message: "Choose a different question for each answer." }); continue; }
      if (hasContactDetails(a)) {
        ctx.addIssue({ code: "custom", path: [`a${i}`], message: "Please remove phone numbers, emails and social media handles. Contact details are shared only after a mutual match." });
        continue;
      }
      out.push({ q, a });
    }
    return out;
  });

/** Spots a phone number, email or @handle hidden in free text (lives in contact-check.ts so the browser can use it too). */
export { hasContactDetails };

export const browseSchema = z.object({
  minAge: z.coerce.number().int().min(18).max(80).catch(18),
  maxAge: z.coerce.number().int().min(18).max(80).catch(60),
  religion: z.enum(RELIGIONS).optional().catch(undefined),
  state: z.enum(STATES).optional().catch(undefined),
  // Member-only filters (the public card has no such fields).
  marital: z.enum(["never_married", "divorced", "widowed", "awaiting_divorce"]).optional().catch(undefined),
  diet: z.enum(["veg", "non_veg", "eggetarian", "vegan"]).optional().catch(undefined),
  tongue: z.string().trim().max(40).optional().transform((v) => (v ? cleanTongue(v) : undefined)).catch(undefined),
  /** Part of the community or caste the family wrote (members only: the public card does not show it). */
  community: z.string().trim().max(40).optional().transform((v) => (v ? cleanCommunity(v) : undefined)).catch(undefined),
  /** Work or studies, by the start of a word: "doc", "software", "B.Tech" (members only). Letters and numbers, nothing else. */
  job: z.string().trim().max(40).optional().transform((v) => (v ? searchWork(v).replace(/\./g, "").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim() || undefined : undefined)).catch(undefined),
  /** Yearly income in lakh, at least (members only: it is on the full profile). */
  minIncome: z.coerce.number().int().min(1).max(500).optional().catch(undefined),
  manglik: z.enum(["yes", "no"]).optional().catch(undefined),
  /** Shortest height wanted, in cm (members only). */
  minHeight: z.coerce.number().int().min(140).max(200).optional().catch(undefined),
  photo: z.literal("1").optional().catch(undefined),
  clean: z.literal("1").optional().catch(undefined),
  /** Only people whose profile this person has not opened yet. */
  fresh: z.literal("1").optional().catch(undefined),
  sort: z.enum(["new", "age", "active", "guna"]).catch("new"),
  seek: z.enum(["female", "male"]).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(500).catch(1),
});

/** Checkbox groups arrive as several values under one name. */
const many = <T extends readonly [string, ...string[]]>(values: T, max: number) =>
  z.array(z.enum(values)).max(max).catch([]);

export const prefsSchema = z
  .object({
    ageMin: z.coerce.number().int().min(18).max(80),
    ageMax: z.coerce.number().int().min(18).max(80),
    religions: many(RELIGIONS, 12),
    states: many(STATES, 40),
    marital: many(["never_married", "divorced", "widowed", "awaiting_divorce"] as const, 4),
    // Optional so the one-tap actions (age range, widen) can leave them out and keep what was saved.
    noManglik: z.preprocess((v) => (v === undefined ? undefined : v === "1" || v === true), z.boolean().optional()),
    minHeight: z.preprocess((v) => (v === "" || v === null ? null : v), z.coerce.number().int().min(140).max(200).nullable().optional()),
    community: z.preprocess((v) => (typeof v === "string" ? v.trim() || null : v ?? undefined), z.string().max(40).nullable().optional()),
    vegOnly: z.preprocess((v) => (v === undefined ? undefined : v === "1" || v === true), z.boolean().optional()),
  })
  .refine((v) => v.ageMin <= v.ageMax, { message: "The lower age must not be above the upper age.", path: ["ageMax"] });

export const interestNoteSchema = optionalText(300).refine((t) => !t || !hasContactDetails(t), {
  message: "Please remove phone numbers, emails and social media handles. Contact details are shared only after a mutual match.",
});

/** A tapped reason is enough on its own, except "Something else"; the words are optional next to it. */
export const reportSchema = z
  .object({ kind: z.enum(Object.keys(REPORT_KINDS) as [ReportKind, ...ReportKind[]]).optional().catch(undefined), reason: trimmed(460) })
  .refine((v) => (v.kind && v.kind !== "other") || v.reason.length >= 3, { path: ["reason"], message: "Tell us briefly what is wrong." })
  .transform((v) => ({ reason: [v.kind && v.kind !== "other" ? REPORT_KINDS[v.kind] : "", v.reason].filter(Boolean).join(": ") }));

/** Turns Zod issues into { field: firstMessage } for showing next to inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
