import { test } from "node:test";
import assert from "node:assert/strict";
import { forGender } from "../../lib/fields.ts";
import { CITY_NAMES, WORK_NAMES, cityText, cleanCity, cleanCommunity, cleanWork, communityText, placeName, placeText, searchWork, shownValues, workText } from "../../lib/words.ts";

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

test("work: the family's way of writing it finds our spelling, and a short search stays wide", () => {
  assert.equal(cleanWork("Govt. Job"), "Government employee");
  assert.equal(cleanWork("CA"), "Chartered accountant");
  assert.equal(cleanWork("सरकारी नौकरी"), "Government employee");
  assert.equal(workText("hi", "housewife"), "गृहिणी");
  assert.equal(workText("hi", "College lecturer"), "कॉलेज व्याख्याता");
  assert.equal(workText("hi", "School teacher", "female"), "स्कूल शिक्षिका");
  assert.equal(workText("hi", "School teacher", "male"), "स्कूल शिक्षक");
  assert.equal(cleanWork("शिक्षिका"), "Teacher");
  assert.equal(searchWork("army"), "army");
  assert.equal(searchWork("CA"), "CA");
  assert.equal(searchWork("शिक्षक"), "Teacher");
  assert.equal(searchWork("govt job"), "Government employee");
});

test("a Hindi form shows Hindi, and saving it changes nothing", () => {
  for (const w of WORK_NAMES) for (const g of ["male", "female"]) assert.equal(cleanWork(workText("hi", w, g)!), w);
  for (const c of CITY_NAMES) assert.equal(cleanCity(cityText("hi", c)!), c);
  const saved = { city: "Pune", profession: "Software engineer", fatherWork: "Runs a hardware shop", motherWork: "Beekeeper", motherTongue: "Gujarati", community: "Kayastha", about: "Hi" };
  assert.deepEqual(shownValues("en", saved), saved);
  assert.deepEqual(shownValues("hi", saved), { city: "पुणे", profession: "सॉफ़्टवेयर इंजीनियर", fatherWork: "हार्डवेयर की दुकान", motherWork: "Beekeeper", motherTongue: "गुजराती", community: "कायस्थ", about: "Hi" });
});

test("Hindi questions fit the person who answers", () => {
  assert.equal(forGender("मना नहीं कर सकता/सकती…", "female"), "मना नहीं कर सकती…");
  assert.equal(forGender("ढूँढ रहा/रही हूँ जो…", "male"), "ढूँढ रहा हूँ जो…");
  assert.equal(forGender("Yes/no", "female"), "Yes/no");
});

test("communities: one spelling in the database, Hindi on Hindi pages, the family's own word when we do not know it", () => {
  assert.equal(cleanCommunity(" ब्राह्मण "), "Brahmin");
  assert.equal(cleanCommunity("aggarwal"), "Agarwal");
  assert.equal(cleanCommunity("Saraswat Brahmin"), "Saraswat Brahmin");
  assert.equal(communityText("hi", "Kayastha"), "कायस्थ");
  assert.equal(communityText("hi", "Saraswat"), "Saraswat");
  assert.equal(communityText("en", "Kayastha"), "Kayastha");
});
