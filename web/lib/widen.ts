import type { Prefs } from "@/lib/data";

/** The one-tap ways to loosen saved preferences, each dropping or stretching a single choice. */
export const WIDEN_KINDS = ["age", "religion", "state", "marital"] as const;
export type WidenKind = (typeof WIDEN_KINDS)[number];

/** Whether this kind would change anything for these preferences. */
export function canWiden(p: Prefs, k: WidenKind): boolean {
  if (k === "age") return p.age_min > 18 || p.age_max < 80;
  if (k === "religion") return p.religions.length > 0;
  if (k === "state") return p.states.length > 0;
  return p.marital.length > 0;
}

/** The preferences with one choice loosened; everything else stays as saved. */
export function widen(p: Prefs, k: WidenKind): Prefs {
  if (k === "age") return { ...p, age_min: Math.max(18, p.age_min - 3), age_max: Math.min(80, p.age_max + 3) };
  if (k === "religion") return { ...p, religions: [] };
  if (k === "state") return { ...p, states: [] };
  return { ...p, marital: [] };
}
