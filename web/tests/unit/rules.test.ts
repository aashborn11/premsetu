import { test } from "node:test";
import assert from "node:assert/strict";
import { hasContactDetails, phone, profileSchema, registerSchema } from "../../lib/validation.ts";
import { ageOn, heightLabel, rupees } from "../../lib/fields.ts";
import { placeText } from "../../lib/words.ts";
import { mockSignature } from "../../lib/payments/mock.ts";
import { ORDER_ID } from "../../lib/payments/types.ts";

const base = {
  who: "self", gender: "male", seeking: "female", fullName: "Test Person", email: "T@Example.com", password: "Ramesh123",
  phone: "98765 43210", dobDay: "1", dobMonth: "1", dobYear: "1995", consentTerms: "on", consentData: "on",
};

test("a 10-digit Indian mobile gets +91; junk is refused", () => {
  assert.equal(phone.parse("98765 43210"), "+919876543210");
  assert.equal(phone.parse("+44 7700 900123".replace(/\s/g, "")), "+447700900123");
  for (const x of ["098765 43210", "91 98765 43210", "+91-98765-43210", "0091 98765 43210", "98765.43210"]) assert.equal(phone.parse(x), "+919876543210", x);
  for (const x of ["5123456789", "+91 51234 56789", "0987654321", "447700900123"]) assert.equal(phone.safeParse(x).success, false, x);
  assert.equal(phone.safeParse("12345").success, false);
  assert.equal(phone.safeParse("abcdefghij").success, false);
});

test("register: valid input passes, email is lower-cased, consents are required", () => {
  const ok = registerSchema.safeParse(base);
  assert.ok(ok.success);
  assert.equal(ok.data.email, "t@example.com");
  assert.equal(registerSchema.safeParse({ ...base, consentData: undefined }).success, false);
  assert.equal(registerSchema.safeParse({ ...base, consentTerms: undefined }).success, false);
});

test("register: who the profile is for also says who creates it, and settles man or woman", () => {
  const { gender: _g, ...noGender } = base;
  const son = registerSchema.safeParse({ ...noGender, who: "son" });
  assert.ok(son.success);
  assert.deepEqual([son.data.gender, son.data.managedBy], ["male", "parent"]);
  const sister = registerSchema.safeParse({ ...base, who: "sister", gender: "male", seeking: "male" });
  assert.ok(sister.success);
  assert.deepEqual([sister.data.gender, sister.data.managedBy], ["female", "sibling"], "the plain words win over a stale choice");
  assert.equal(registerSchema.safeParse({ ...noGender, who: "relative" }).success, false, "a relative can be either");
  for (const who of [undefined, "", "constructor"]) assert.equal(registerSchema.safeParse({ ...base, who }).success, false, String(who));
});

test("register: legal age is 21 for men and 18 for women", () => {
  const y = new Date().getFullYear();
  const man19 = { ...base, dobYear: String(y - 19) };
  assert.equal(registerSchema.safeParse(man19).success, false);
  assert.ok(registerSchema.safeParse({ ...man19, gender: "female", seeking: "male" }).success);
  assert.equal(registerSchema.safeParse({ ...base, gender: "female", seeking: "male", dobYear: String(y - 17) }).success, false);
});

test("register: impossible dates and weak passwords are refused", () => {
  assert.equal(registerSchema.safeParse({ ...base, dobDay: "31", dobMonth: "2" }).success, false);
  assert.equal(registerSchema.safeParse({ ...base, password: "password" }).success, false);
  assert.equal(registerSchema.safeParse({ ...base, password: "Short1" }).success, false);
});

test("contact details hidden in free text are caught", () => {
  for (const bad of ["call me 98765 43210", "9 8 7 6 5 4 3 2 1 0", "mail me a@b.com", "insta @rohan.k", "WhatsApp me"]) {
    assert.ok(hasContactDetails(bad), bad);
  }
  for (const fine of ["I love cricket and cooking.", "Working at TCS for 5 years, 2 siblings.", "Born in 1995"]) {
    assert.equal(hasContactDetails(fine), false, fine);
  }
});

test("profile: 'About' with a phone number is refused; blanks become null", () => {
  const p = { fullName: "Test Person", phone: "9876543210", maritalStatus: "never_married", heightCm: "", annualIncomeLakh: "", religion: "", state: "" };
  const ok = profileSchema.safeParse({ ...p, about: "", community: "" });
  assert.ok(ok.success);
  assert.equal(ok.data.community, null);
  assert.equal(profileSchema.safeParse({ ...p, about: "my number 9876543210" }).success, false);
});

test("helpers: age, height, rupees", () => {
  assert.equal(ageOn("2000-06-15", new Date("2026-06-14")), 25);
  assert.equal(ageOn("2000-06-15", new Date("2026-06-15")), 26);
  assert.equal(heightLabel(165), "5 ft 5 in (165 cm)");
  assert.equal(rupees(49900), "₹499");
});

test("mock gateway: signature changes with the body or the secret", () => {
  const body = JSON.stringify({ orderId: "ps_" + "a".repeat(32), status: "paid" });
  const sig = mockSignature("s".repeat(32), body);
  assert.equal(sig, mockSignature("s".repeat(32), body));
  assert.notEqual(sig, mockSignature("t".repeat(32), body));
  assert.notEqual(sig, mockSignature("s".repeat(32), body.replace("paid", "PAID")));
  assert.ok(ORDER_ID.test("ps_" + "0f".repeat(16)));
  assert.equal(ORDER_ID.test("ps_../../etc"), false);
});

test("placeText: city and state, once when they share a name", () => {
  assert.equal(placeText("Pune", "Maharashtra"), "Pune, Maharashtra");
  assert.equal(placeText("Chandigarh", "Chandigarh"), "Chandigarh");
  assert.equal(placeText("delhi", "Delhi"), "delhi");
  assert.equal(placeText(null, "Kerala"), "Kerala");
  assert.equal(placeText("", ""), "");
});

test("easy passwords are refused even when they pass the letter and number rules", async () => {
  const { isCommonPassword, password: pw } = await import("../../lib/validation.ts");
  for (const bad of ["Password1", "Password123", "India@123", "Krishna2001", "Qwerty12", "Iloveyou1", "Premsetu@1", "Welcome@2026"]) {
    assert.equal(isCommonPassword(bad), true, bad);
    assert.equal(pw.safeParse(bad).success, false, bad);
  }
  for (const ok of ["Neem7Tree", "Chai4Monsoon", "Password1Banana", "Ganga9Ghat"]) {
    assert.equal(isCommonPassword(ok), false, ok);
    assert.equal(pw.safeParse(ok).success, true, ok);
  }
});

test("contact details cannot hide in Hindi digits, links, spelled-out numbers or short fields", () => {
  for (const bad of [
    "मेरा नंबर ९८७६५४३२१० है", "call 98_76_54_32_10", "see www.example.in", "wa.me/919876543210", "https://t.me/someone",
    "nine eight seven six five four three two one zero", "नौ आठ सात छह पाँच चार तीन दो एक", "find me on facebook",
  ]) assert.equal(hasContactDetails(bad), true, bad);
  for (const ok of ["Born in 1995, working since 2018.", "Two brothers and one sister.", "MBA, 5 years at a bank", "Love old songs and long walks"])
    assert.equal(hasContactDetails(ok), false, ok);
  const base = { fullName: "Aditi Sharma", religion: "", maritalStatus: "never_married", phone: "9876543210", annualIncomeLakh: "", heightCm: "" };
  const paths = (v: object) => (profileSchema.safeParse({ ...base, ...v }).error?.issues ?? []).map((i) => i.path.join("."));
  assert.ok(paths({ profession: "Teacher 9876543210" }).includes("profession"));
  assert.ok(paths({ fullName: "Aditi wa.me/919876543210" }).includes("fullName"));
  assert.ok(!paths({ profession: "Teacher" }).includes("profession"));
  assert.ok(!paths({}).includes("fullName"));
});

test("return addresses stay on this site, even with hidden tabs or backslashes", async () => {
  const { safePath } = await import("../../lib/safe-path.ts");
  for (const bad of ["//evil.com", "/\\evil.com", "/\t/evil.com", "/\n/evil.com", "/ /evil.com", "https://evil.com", "evil.com", "", "/\u0000x"])
    assert.equal(safePath(bad, "/me"), "/me", JSON.stringify(bad));
  assert.equal(safePath("/browse?seek=female#top", "/me"), "/browse?seek=female#top");
  assert.equal(safePath("/p/../me/edit", "/"), "/me/edit");
  assert.equal(safePath(undefined, "/"), "/");
});

test("a report: a tapped reason is enough, \"something else\" needs words", async () => {
  const { reportSchema } = await import("../../lib/validation.ts");
  const say = (x: object) => { const r = reportSchema.safeParse({ reason: "", ...x }); return r.success ? r.data.reason : null; };
  assert.equal(say({ kind: "money" }), "Asked for money");
  assert.equal(say({ kind: "money", reason: " for a visa " }), "Asked for money: for a visa");
  assert.equal(say({ kind: "other" }), null);
  assert.equal(say({ kind: "other", reason: "Uses my photo" }), "Uses my photo");
  assert.equal(say({ reason: "Uses my photo" }), "Uses my photo");
  assert.equal(say({}), null);
  assert.equal(say({ kind: "<b>x</b>" }), null);
});
