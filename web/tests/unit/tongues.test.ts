import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanTongue, tongueText, TONGUES } from "../../lib/tongues.ts";

test("mother tongues get one spelling, whatever script or case they were typed in", () => {
  for (const [typed, stored] of [["hindi", "Hindi"], [" हिंदी ", "Hindi"], ["हिन्दी", "Hindi"], ["Panjabi", "Punjabi"], ["oriya", "Odia"], ["Hindi, english", "Hindi, English"], ["urdu and hindi", "Urdu and Hindi"], ["Kinnauri", "Kinnauri"], ["", ""]] as const)
    assert.equal(cleanTongue(typed), stored);
});

test("shown in Hindi on Hindi pages, and left alone when we do not know the word", () => {
  assert.equal(tongueText("hi", "Gujarati"), "गुजराती");
  assert.equal(tongueText("hi", "Hindi, English"), "हिन्दी, अंग्रेज़ी");
  assert.equal(tongueText("hi", "Kinnauri"), "Kinnauri");
  assert.equal(tongueText("en", "Gujarati"), "Gujarati");
  assert.equal(tongueText("hi", null), null);
  for (const x of TONGUES) { assert.equal(cleanTongue(x), x); assert.notEqual(tongueText("hi", x), x); }
});
