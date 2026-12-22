import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCallbackAlert, buildDigestMail, buildExistingAccountMail, buildMail, buildSecurityMail, who } from "../../lib/mail-text.ts";

const kavya = { firstName: "Kavya Sharma", age: 26, city: "Jaipur" };

test("email names the person by first name, age and city only", () => {
  assert.equal(who(kavya), "Kavya, 26, Jaipur");
  assert.equal(who({ firstName: "  Imran  Qureshi ", age: 31, city: null }), "Imran, 31");
  const m = buildMail("interest", "rohan@example.test", kavya, "https://premsetu.example/");
  assert.equal(m.to, "rohan@example.test");
  assert.match(m.subject, /^Kavya sent you interest/);
  assert.ok(!m.text.includes("Sharma") && !m.html.includes("Sharma"), "surname leaked");
  assert.ok(m.text.includes("https://premsetu.example/me\n"), "no link to My PremSetu");
  assert.ok(m.text.includes("/me/account#email"), "no way to turn emails off");
  assert.ok(m.text.includes("ने आपको रुचि भेजी है"), "no Hindi");
});

test("match email says what changed, and both languages are there", () => {
  const m = buildMail("match", "kavya@example.test", { firstName: "Rohan", age: 32, city: "Pune" }, "https://x.test");
  assert.equal(m.subject, "You have a match on PremSetu");
  assert.ok(m.text.includes("Rohan, 32, Pune and you both said yes."));
  assert.ok(m.html.includes('lang="hi"'));
});

test("names cannot inject HTML into the email", () => {
  const m = buildMail("interest", "a@b.test", { firstName: '<img src=x onerror="alert(1)">', age: 30, city: "<b>X</b>" }, "https://x.test");
  assert.ok(!m.html.includes("<img src=x"), "raw HTML from a name reached the email");
  assert.ok(!m.html.includes("<b>X</b>"));
});

test("taken-email note points to log in and a new password, in both languages", () => {
  const m = buildExistingAccountMail("kavya@example.test", "https://premsetu.example/");
  assert.equal(m.subject, "You already have a PremSetu account");
  assert.ok(m.text.includes("https://premsetu.example/login"));
  assert.ok(m.text.includes("https://premsetu.example/forgot"));
  assert.ok(m.html.includes('lang="hi"'));
});

test("the call-back alert names the family by first name and ID, with no phone number", () => {
  const m = buildCallbackAlert("team@example.com", "https://premsetu.example/", "Rohan Mehta", "PS10001");
  assert.equal(m.subject, "Call back: PS10001");
  assert.match(m.text, /^Rohan \(PS10001\) asked us to call them back\./);
  assert.match(m.text, /https:\/\/premsetu\.example\/admin#callbacks/);
  assert.doesNotMatch(m.text + m.html, /\d{10}/);
});

test("the daily reminder gives a count and a link, never a name, in both languages", () => {
  const one = buildDigestMail("a@example.com", 1, "https://premsetu.example");
  assert.equal(one.subject, "1 family is waiting for your answer");
  const m = buildDigestMail("a@example.com", 3, "https://premsetu.example/");
  assert.equal(m.subject, "3 families are waiting for your answer");
  assert.match(m.text, /https:\/\/premsetu\.example\/me\/activity/);
  assert.match(m.text, /3 परिवार/);
  assert.match(m.text, /me\/account#email/, "a way to stop these emails");
});

test("security notices: in both languages, with a way to act if it was not you", () => {
  const pw = buildSecurityMail("a@b.co", "https://premsetu.ulki.in/", "password");
  assert.ok(pw.text.includes("https://premsetu.ulki.in/forgot") && pw.text.includes("पासवर्ड"));
  const del = buildSecurityMail("a@b.co", "https://premsetu.ulki.in", "deleted");
  assert.ok(del.text.includes("https://premsetu.ulki.in/contact") && del.text.includes("हटा दिए"));
  assert.ok(!del.html.includes("undefined"));
});
