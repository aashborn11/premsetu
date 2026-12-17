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
