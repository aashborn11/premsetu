import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanUtr, upiLink, upiNote } from "../../lib/upi.ts";
import { buildMemberMail, buildUpiAlert } from "../../lib/mail-text.ts";

test("UPI link: amount in rupees with paise, %20 for spaces, INR", () => {
  const l = upiLink({ upiId: "7409868966@axl", payee: "PremSetu", amountPaise: 49900, note: "PremSetu 4F2A9C" });
  assert.equal(l, "upi://pay?pa=7409868966%40axl&pn=PremSetu&am=499.00&cu=INR&tn=PremSetu%204F2A9C");
  assert.ok(!l.includes("+"));
});

test("UTR: 12 digits, spaces and labels removed, anything else refused", () => {
  assert.equal(cleanUtr("UTR: 4123 5678 9012"), "412356789012");
  assert.equal(cleanUtr("412356789012"), "412356789012");
  assert.equal(cleanUtr("41235678901"), null);
  assert.equal(cleanUtr("4123567890123"), null);
  assert.equal(cleanUtr(""), null);
});

test("UPI note is short and does not carry the name", () => {
  assert.equal(upiNote("4f2a9c00-0000-4000-8000-000000000000"), "PremSetu 4F2A9C");
});

test("membership email has both languages and a browse link; alert has first name and UTR only", () => {
  const m = buildMemberMail("a@b.in", "https://premsetu.ulki.in/");
  assert.match(m.text, /membership is now on/);
  assert.match(m.text, /सदस्यता अब चालू है/);
  assert.match(m.html, /https:\/\/premsetu\.ulki\.in\/browse/);
  const a = buildUpiAlert("team@x.in", "https://premsetu.ulki.in", "Kavya <b>Sharma</b>", "412356789012", "₹499");
  assert.match(a.text, /^Kavya says they paid ₹499/);
  assert.ok(!a.text.includes("Sharma"), "surname in the alert");
  assert.ok(!a.html.includes("<b>"), "HTML from a name got into the alert");
});
