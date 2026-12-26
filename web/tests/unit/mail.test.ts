import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCallbackAlert, buildDigestMail, buildExistingAccountMail, buildMail, buildMemberMail, buildRegisteredMail, buildPeopleMail, buildPlanEndMail, buildResetMail, buildReviewMail, buildSecurityMail, buildTeamAlert, buildUpiAlert, SUPABASE_MAILS, supabaseMail, who } from "../../lib/mail-text.ts";

const kavya = { firstName: "Kavya Sharma", age: 26, city: "Jaipur", cityHi: "जयपुर" };

test("email names the person by first name, age and city only", () => {
  assert.deepEqual(who(kavya), { first: "Kavya", en: "26, from Jaipur", hi: "26 साल, जयपुर" });
  assert.deepEqual(who({ firstName: "  Imran  Qureshi ", age: 31, city: null }), { first: "Imran", en: "31", hi: "31 साल" });
  const m = buildMail("interest", "rohan@example.test", kavya, "https://premsetu.example/");
  assert.equal(m.to, "rohan@example.test");
  assert.match(m.subject, /^Kavya sent you interest/);
  assert.ok(!m.text.includes("Sharma") && !m.html.includes("Sharma"), "surname leaked");
  assert.ok(m.text.includes("https://premsetu.example/me\n"), "no link to My PremSetu");
  assert.ok(m.text.includes("/me/account#email"), "no way to turn emails off");
  assert.ok(m.text.includes("ने आपको रुचि भेजी है"), "no Hindi");
  assert.ok(m.html.includes("देखें और जवाब दें</a>"), "no Hindi button");
});

test("match email says what changed, and both languages are there", () => {
  const m = buildMail("match", "kavya@example.test", { firstName: "Rohan", age: 32, city: "Pune", cityHi: "पुणे" }, "https://x.test");
  assert.equal(m.subject, "You and Rohan both said yes");
  assert.ok(m.text.includes("You and Rohan both said yes.") && m.text.includes("Rohan is 32, from Pune.") && m.text.includes("पुणे"));
  assert.ok(m.html.includes(">Call or message Rohan</a>") && m.text.includes("/me/activity"));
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

test("the team's answer on a profile: three different emails, none saying what was wrong", () => {
  const all = (["live", "changes_live", "sent_back"] as const).map((n) => buildReviewMail("a@b.co", "https://x.test/", n));
  assert.equal(new Set(all.map((m) => m.subject)).size, 3);
  assert.ok(all[0]!.text.includes("https://x.test/browse") && all[2]!.text.includes("https://x.test/me\n"));
  for (const m of all) { assert.ok(m.html.includes('lang="hi"')); assert.doesNotMatch(m.text, /photo|फ़ोटो|phone/i); }
});

test("every email has the same shape: one heading, pictures with an empty alt from our own site, one main button, no scripts", async () => {
  const { existsSync } = await import("node:fs");
  const s = "https://x.test/";
  const all = [buildMail("interest", "a@b.co", kavya, s), buildMail("match", "a@b.co", kavya, s), buildMemberMail("a@b.co", s), buildRegisteredMail("a@b.co", s), buildDigestMail("a@b.co", 2, s),
    buildReviewMail("a@b.co", s, "live"), buildReviewMail("a@b.co", s, "sent_back"), buildSecurityMail("a@b.co", s, "password"), buildSecurityMail("a@b.co", s, "deleted"),
    buildResetMail("a@b.co", s, "https://x.test/reset?t=1"), buildExistingAccountMail("a@b.co", s), buildPeopleMail("a@b.co", 2, s), buildPlanEndMail("a@b.co", "gold", "2027-01-05T10:00:00Z", s), buildPlanEndMail("a@b.co", "silver", "2027-01-05T10:00:00Z", s),
    buildTeamAlert("a@b.co", s, "report", 2), buildTeamAlert("a@b.co", s, "review", 1), buildUpiAlert("a@b.co", s, "Priya", "123", "₹499"), buildCallbackAlert("a@b.co", s, "Rohan", "PS1")];
  for (const m of all) {
    assert.equal(m.html.match(/<h1/g)?.length, 1, m.subject);
    assert.equal(m.html.match(/background:#9b2d40/g)?.length, 1, m.subject);
    for (const [img, src] of m.html.matchAll(/<img src="([^"]+)"[^>]*>/g)) {
      assert.match(img, /alt=""/);
      assert.ok(src!.startsWith("https://x.test/art/mail/") && existsSync(`public${new URL(src!).pathname}`), src);
    }
    assert.doesNotMatch(m.html, /<script|undefined|\/\/art/);
  }
});

test("plan ending: names the plan and the day in India, says nothing is charged", () => {
  const m = buildPlanEndMail("a@b.co", "gold", "2027-01-05T20:00:00Z", "https://x.test"); // 1:30 am on the 6th in India
  assert.equal(m.subject, "Your Gold plan ends on 6 January");
  assert.match(m.text, /nothing will be charged/);
  assert.ok(m.text.includes("6 जनवरी") && m.text.includes("https://x.test/membership?pick=gold"));
});

test("weekly new people: a count, and how to stop it", () => {
  assert.equal(buildPeopleMail("a@b.co", 1, "https://x.test").subject, "1 new person fits what you are looking for");
  const m = buildPeopleMail("a@b.co", 4, "https://x.test/");
  assert.ok(m.text.startsWith("4 new people fit") && m.text.includes("https://x.test/me/account#email"));
});

test("the emails Supabase sends: the saved files are current, and the link works on any device", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const k of SUPABASE_MAILS) {
    const m = supabaseMail(k);
    assert.equal(await readFile(`supabase/email-templates/${k}.html`, "utf8"), m.html + "\n", "run node scripts/mail-templates.mjs");
    assert.ok(m.html.includes("{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type="), "token link, not the same-browser one");
    assert.ok(m.html.includes('src="{{ .SiteURL }}/art/mail/'));
  }
});
