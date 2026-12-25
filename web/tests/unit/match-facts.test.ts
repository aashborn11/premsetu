import { test } from "node:test";
import assert from "node:assert/strict";
import { matchFacts } from "../../lib/astro/baba";
import { kundaliFor } from "../../lib/astro/store";
import { gunaMilan, mangalOf } from "../../lib/astro/koota";

// What Baba is told about the other person in a match: only Moon sign, nakshatra, Mangal dosha and the site's result.
test("match facts carry the result but none of the other person's birth details", () => {
  const me = kundaliFor("1996-03-14", { time: "06:45", place: "jaipur" })!;
  const them = kundaliFor("1994-11-02", { time: "21:10", place: "lucknow" })!;
  assert.ok(me && them, "test charts");
  const g = gunaMilan(me.chart.lon.moon, them.chart.lon.moon);
  const facts = matchFacts({ ...g, me, them: { moonSign: them.moonSign, nakshatra: them.nakshatra, mangal: mangalOf(them) }, brideIsMe: true });
  assert.match(facts, new RegExp(`${g.total} of 36`));
  assert.match(facts, /nadi \d+\/8/);
  assert.match(facts, /this person is the bride/);
  for (const secret of ["1994", "21:10", "Lucknow", "lucknow"]) assert.ok(!facts.includes(secret), `leaked ${secret}`);
});
