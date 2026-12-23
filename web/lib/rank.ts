import { inCommon, prefFit, type Common, type CommonFacts, type FitFacts, type FitPrefs } from "./common";

/**
 * The order of "Suggested for you". Everyone here already fits what the member asked for; this decides who comes first:
 * people whose own wishes the member fits, who share something, who are around, and who the member has not opened yet.
 * A small daily shuffle moves people of about the same strength, so the six faces are not the same every morning.
 * Pure (no DB), so it is unit-tested.
 */
export type Candidate = { id: string; facts: CommonFacts; prefs: FitPrefs | null; photo: boolean; activeDays: number | null; seen: boolean };
export type Ranked = { id: string; common: Common[] };

/** 0 to 1, the same all day for the same two people (FNV-1a). */
export function dayMix(a: string, b: string, day: string): number {
  let h = 0x811c9dc5;
  for (const ch of `${a}|${b}|${day}`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return h / 0xffffffff;
}

export function rankSuggestions(me: { id: string } & CommonFacts & FitFacts, people: Candidate[], day: string): Ranked[] {
  return people
    .map((c) => {
      const common = inCommon(me, c.facts);
      const misses = c.prefs ? prefFit(c.prefs, me).filter((f) => !f.ok).length : 0;
      const mutual = !c.prefs ? 0 : misses ? -2 * Math.min(misses, 3) : 3;
      const around = c.activeDays === null ? 0 : c.activeDays <= 7 ? 1.5 : 0.7;
      const score = mutual + Math.min(common.length, 4) * 0.8 + (c.photo ? 2 : 0) + around - (c.seen ? 2.5 : 0) + dayMix(me.id, c.id, day) * 1.5;
      return { id: c.id, common, score };
    })
    .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1))
    .map(({ id, common }) => ({ id, common }));
}
