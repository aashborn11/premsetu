import { test } from "node:test";
import assert from "node:assert/strict";
import { CITY_NAMES, WORK_NAMES, cityText, cleanCity, cleanCommunity, communityText, placeName, placeText, workText } from "../../lib/words.ts";

test("cities get one spelling: old names, Hindi and any case", () => {
  for (const [typed, stored] of [["bangalore", "Bengaluru"], ["मेरठ", "Meerut"], [" MEERUT ", "Meerut"], ["Gurgaon", "Gurugram"], ["new delhi", "Delhi"], ["Mawana", "Mawana"]] as const)
    assert.equal(cleanCity(typed), stored);
});

test("Hindi pages read in Hindi; what we do not know stays as written", () => {
  assert.equal(placeText("Pune", "Maharashtra", "hi"), "पुणे, महाराष्ट्र");
  assert.equal(placeText("Delhi", "Delhi", "hi"), "दिल्ली");
  assert.equal(placeText("Mawana", "Uttar Pradesh", "hi"), "Mawana, उत्तर प्रदेश");
  assert.equal(placeText("Pune", "Maharashtra"), "Pune, Maharashtra");
  assert.equal(placeName("hi", "Pune"), "पुणे");
  assert.equal(placeName("hi", "Kerala"), "केरल");
  assert.equal(workText("hi", "software Engineer"), "सॉफ़्टवेयर इंजीनियर");
  assert.equal(workText("hi", "Drone pilot"), "Drone pilot");
  assert.equal(workText("en", "Teacher"), "Teacher");
  for (const c of CITY_NAMES) assert.notEqual(cityText("hi", c), c);
  assert.ok(WORK_NAMES.length > 40 && new Set(WORK_NAMES).size === WORK_NAMES.length);
});

test("communities: one spelling in the database, Hindi on Hindi pages, the family's own word when we do not know it", () => {
  assert.equal(cleanCommunity(" ब्राह्मण "), "Brahmin");
  assert.equal(cleanCommunity("aggarwal"), "Agarwal");
  assert.equal(cleanCommunity("Saraswat Brahmin"), "Saraswat Brahmin");
  assert.equal(communityText("hi", "Kayastha"), "कायस्थ");
  assert.equal(communityText("hi", "Saraswat"), "Saraswat");
  assert.equal(communityText("en", "Kayastha"), "Kayastha");
});
