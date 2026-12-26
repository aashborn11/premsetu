import { test } from "node:test";
import assert from "node:assert/strict";
import { CITY_NAMES, cleanWork, stateOf } from "../../lib/words.ts";
import { STATES } from "../../lib/fields.ts";
import { STATE_OF } from "../../lib/city-state.ts";
import { heightOptions, inToCm } from "../../lib/heights.ts";
import { aboutDraft, type DraftFacts } from "../../lib/about-draft.ts";
import { nextStep, prevStep, resumeAt, stepOf, STEP_FIELDS, STEP_NEEDS, STEPS } from "../../lib/start-steps.ts";
import { hasContactDetails } from "../../lib/contact-check.ts";

test("every town we know has a state, so nobody is asked twice", () => {
  assert.deepEqual(CITY_NAMES.filter((c) => !stateOf(c)), []);
  for (const s of Object.values(STATE_OF)) assert.ok((STATES as readonly string[]).includes(s), s);
  assert.equal(stateOf("bangalore"), "Karnataka");
  assert.equal(stateOf("मेरठ"), "Uttar Pradesh");
  assert.equal(stateOf("Chota Udaipur"), null);
});

test("work typed in Hindi is stored once", () => {
  assert.equal(cleanWork("शिक्षक"), "Teacher");
  assert.equal(cleanWork("Beekeeper "), "Beekeeper");
});

test("heights are listed in feet and inches and keep a height saved in cm", () => {
  assert.equal(inToCm(64), 163);
  const o = heightOptions();
  assert.deepEqual([o[0]!.ft, o[0]!.in, o.at(-1)!.ft, o.at(-1)!.in], [4, 4, 7, 0]);
  assert.ok(heightOptions("162").some((x) => x.cm === 162 && x.ft === 5 && x.in === 4));
  assert.equal(heightOptions(125)[0]!.cm, 125);
});

test("the guided profile covers everything a profile needs, in order", () => {
  const cols = Object.values(STEP_NEEDS).flatMap((x) => x!.map(([, c]) => c)).sort();
  assert.deepEqual(cols, ["about", "city", "education", "height_cm", "mother_tongue", "photo_path", "profession", "religion", "state"]);
  for (const [s, needs] of Object.entries(STEP_NEEDS)) if (s !== "photo") for (const [f] of needs!) assert.ok(STEP_FIELDS[s as "body"].includes(f), f);
  assert.equal(nextStep("photo"), "done");
  assert.equal(prevStep("body"), null);
  assert.equal(stepOf("profession"), "work");
  assert.equal(resumeAt(["about", "city"]), "home");
  assert.equal(resumeAt([]), "done");
  assert.equal(STEPS.length, 8);
});

const kavya: DraftFacts = { full_name: "Kavya Sharma", gender: "female", managed_by: "self", city: "Jaipur", education: "M.Sc. Chemistry", profession: "Teacher", family_type: "joint",
  father_work: "Runs a hardware shop", mother_work: "Homemaker", brothers: 1, sisters: 2, diet: "veg" };

test("the first draft says only what the family told us, in their voice", () => {
  assert.equal(aboutDraft("en", kavya),
    "I live in Jaipur. I am a teacher. I studied M.Sc. Chemistry. We are a joint family, with one brother and two sisters. My father runs a hardware shop and my mother is a homemaker. I am vegetarian.");
  assert.equal(aboutDraft("en", { ...kavya, managed_by: "parent", brothers: null, sisters: null, father_work: null, family_type: null, diet: null }),
    "Kavya lives in Jaipur. She is a teacher. She studied M.Sc. Chemistry. Her mother is a homemaker.");
  assert.equal(aboutDraft("en", { ...kavya, managed_by: "sibling", gender: "male", full_name: "Arjun Verma", city: null, profession: "Runs a family business", education: null, father_work: "Retired", mother_work: null, family_type: "nuclear", brothers: 0, sisters: 0, diet: "non_veg" }),
    "Arjun runs a family business. We are a small, nuclear family. His father is retired.");
  assert.equal(aboutDraft("en", { ...kavya, city: null, education: null, profession: null, family_type: null, father_work: null, mother_work: null, brothers: null, sisters: null, diet: null }), "");
  assert.match(aboutDraft("hi", kavya), /^मैं जयपुर में रहती हूँ। पेशे से शिक्षिका हूँ।/);
  assert.match(aboutDraft("hi", { ...kavya, managed_by: "parent" }), /^Kavya जयपुर में रहती हैं। पेशे से शिक्षिका हैं।/);
  for (const l of ["en", "hi"] as const) assert.equal(hasContactDetails(aboutDraft(l, kavya)), false);
});
