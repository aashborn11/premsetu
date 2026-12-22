/**
 * "What you have in common": a few facts two people share, for the profile page.
 * Pure (no DB), so it is unit-tested. Only compares facts the viewer may already see.
 */
export type CommonFacts = {
  mother_tongue: string | null;
  city: string | null;
  state: string | null;
  religion: string | null;
  diet: string | null;
  family_type: string | null;
};
export type CommonKind = "place" | "tongue" | "religion" | "diet" | "family";
export type Common = { kind: CommonKind; value: string };

const same = (a: string | null, b: string | null) =>
  !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

export function inCommon(me: CommonFacts, them: CommonFacts): Common[] {
  const out: Common[] = [];
  if (same(me.city, them.city) && same(me.state, them.state)) out.push({ kind: "place", value: them.city! });
  else if (same(me.state, them.state)) out.push({ kind: "place", value: them.state! });
  if (same(me.mother_tongue, them.mother_tongue)) out.push({ kind: "tongue", value: them.mother_tongue! });
  if (same(me.religion, them.religion)) out.push({ kind: "religion", value: them.religion! });
  if (same(me.diet, them.diet)) out.push({ kind: "diet", value: them.diet! });
  if (same(me.family_type, them.family_type)) out.push({ kind: "family", value: them.family_type! });
  return out;
}

/**
 * "Your preferences": how a profile sits against what the viewer said they are looking for.
 * Only parts the viewer actually narrowed down are listed (an empty list means "any").
 */
export type FitPrefs = { age_min: number; age_max: number; religions: string[]; states: string[]; marital: string[];
  no_manglik?: boolean; min_height?: number | null; community?: string | null; veg_only?: boolean };
export type FitFacts = { age: number; religion: string | null; state: string | null; marital_status: string;
  manglik?: string | null; height_cm?: number | null; community?: string | null; diet?: string | null };
export type FitKind = "age" | "religion" | "marital" | "state" | "manglik" | "height" | "community" | "veg";
export type Fit = { kind: FitKind; ok: boolean };

export function prefFit(p: FitPrefs, them: FitFacts): Fit[] {
  const out: Fit[] = [{ kind: "age", ok: them.age >= p.age_min && them.age <= p.age_max }];
  if (p.religions.length) out.push({ kind: "religion", ok: !!them.religion && p.religions.includes(them.religion) });
  if (p.marital.length) out.push({ kind: "marital", ok: p.marital.includes(them.marital_status) });
  if (p.states.length) out.push({ kind: "state", ok: !!them.state && p.states.includes(them.state) });
  if (p.no_manglik) out.push({ kind: "manglik", ok: them.manglik !== "yes" });
  if (p.min_height) out.push({ kind: "height", ok: !!them.height_cm && them.height_cm >= p.min_height });
  if (p.community) out.push({ kind: "community", ok: !!them.community && them.community.toLowerCase().includes(p.community.toLowerCase()) });
  if (p.veg_only) out.push({ kind: "veg", ok: them.diet === "veg" || them.diet === "vegan" });
  return out;
}
