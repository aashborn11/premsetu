// Runs every function of lib/data.ts once against a real database (the demo's: same migrations and row rules), as the site
// calls it. The tests in tests/db check the rules with their own SQL; this one checks the site's SQL. It exists because
// reporting a profile failed for every member for weeks: its rule tests passed, and no test ran the site's own statement.
import { test, before } from "node:test";
import assert from "node:assert/strict";

Object.assign(process.env, { PREMSETU_MODE: "local", PREMSETU_DEMO: "1", DATABASE_URL: "pglite", SESSION_SECRET: "test-only-secret-0123456789-0123456789-0123456789", SITE_URL: "http://localhost:3000", PAYMENT_PROVIDER: "mock", ADMIN_EMAIL: "team@premsetu.test" });
type Data = typeof import("../../lib/data.ts");
let d: Data;
before(async () => { d = await import("../../lib/data.ts"); });

const id = (n: number | string) => `00000000-0000-4000-8000-00000000${n}`;
const [TEAM, ROHAN, ARJUN, KARAN, ANIKET, ADITI, SNEHA, PRIYA, MEERA] = [id("00a1"), id(1001), id(1002), id(1003), id(1006), id(2001), id(2002), id(2003), id(2006)] as string[] as [string, string, string, string, string, string, string, string, string];
const NEW = id(9001), PIC = (uid: string, k = "main-9") => `${uid}/${k}.jpg`;
const who = (uid: string) => d.getViewer({ id: uid, email: "x@premsetu.test" });
const ran = new Set<string>();
/** Calls it and notes that it ran. */
const run = async <K extends keyof Data>(name: K, ...args: Data[K] extends (...a: infer A) => unknown ? A : never): Promise<Data[K] extends (...a: never[]) => Promise<infer R> ? R : never> => {
  ran.add(name);
  return (d[name] as unknown as (...a: unknown[]) => Promise<never>)(...args);
};

test("own profile: read, edit, photos, settings, preferences", async () => {
  assert.equal((await run("getViewer", { id: ROHAN, email: "x@premsetu.test" })).id, ROHAN);
  const me = await run("getMyProfile", ROHAN);
  assert.ok(me?.phone && me.about);
  await run("updateMyProfile", ROHAN, { fullName: "Rohan Mehta", religion: "Hindu", community: "Gujarati", motherTongue: "Gujarati", city: "Pune", state: "Maharashtra", education: "B.Tech", profession: "Software engineer",
    annualIncomeLakh: 20, heightCm: 178, maritalStatus: "never_married", diet: "veg", familyType: "nuclear", fatherWork: null, motherWork: null, brothers: 0, sisters: 1, manglik: "no", smokes: "no", drinks: "sometimes", moves: "maybe", about: "Calm and close to my family. I like cricket.", phone: "+919876500001", managedBy: "self" } as Parameters<Data["updateMyProfile"]>[1]);
  assert.equal((await d.getMyProfile(ROHAN))!.status, "pending_review", "an edit of a live profile is checked first");
  assert.equal(await run("adminReview", TEAM, ROHAN, "approved", null, [], null), "changes_live");
  await run("setMyPrompts", MEERA, [{ q: "sunday", a: "Tea and the crossword." }]);
  await run("setMyPhotoPath", MEERA, PIC(MEERA));
  assert.equal(await run("addExtraPhoto", MEERA, PIC(MEERA, "extra-1")), true);
  const extras = await run("extraPhotos", MEERA, MEERA);
  assert.equal(extras.length, 1);
  assert.equal((await run("myExtraPaths", MEERA)).length, 1);
  assert.ok(await run("removeExtraPhoto", MEERA, extras[0]!));
  await run("setPhotoVisibility", ARJUN, "matches");
  await run("setEmailPrefs", ARJUN, false, true);
  assert.deepEqual(await run("getEmailPrefs", ARJUN), { on_interest: false, on_people: true });
  await run("setHideViews", ARJUN, true);
  assert.equal(await run("getHideViews", ARJUN), true);
  await d.setHideViews(ARJUN, false);
  await run("savePrefs", ROHAN, { ageMin: 21, ageMax: 40, religions: ["Hindu"], states: [], marital: ["never_married"], noManglik: true, minHeight: 150, community: "a", vegOnly: true });
  await d.savePrefs(ROHAN, { ageMin: 21, ageMax: 45, religions: [], states: [], marital: [] });
  assert.equal((await run("getPrefs", ROHAN))!.veg_only, true, "one-tap changes keep the other choices");
  assert.equal((await run("myReviewReply", MEERA))!.reasons.length, 2);
});

test("signing up, twice", async () => {
  const { asOwner } = await import("../../lib/db.ts");
  await asOwner((q) => q(`insert into auth.users (id, email) values ($1, 'new@premsetu.test')`, [NEW]));
  const p = { fullName: "Nila Rao", gender: "female", seeking: "male", dateOfBirth: "1996-02-03", phone: "+919876511111", managedBy: "self" } as const;
  await run("createProfile", NEW, p);
  await d.createProfile(NEW, { ...p, fullName: "Someone Else" });
  assert.equal((await d.getMyProfile(NEW))!.full_name, "Nila Rao");
});

test("looking around: browse with every filter, profiles, suggestions, IDs", async () => {
  const [rohan, arjun] = [await who(ROHAN), await who(ARJUN)];
  const f = { minAge: 18, maxAge: 80, page: 1 };
  const all = { ...f, religion: "Hindu", state: "Kerala", marital: "never_married", diet: "veg", tongue: "Malayalam", community: "a", job: "teach", minIncome: 1, manglik: "no", minHeight: 150, photo: "1" } as const;
  assert.ok((await run("browse", null, f)).total > 0);
  for (const v of [null, arjun, rohan]) for (const sort of ["new", "age", "active"] as const) await d.browse(v, { ...all, sort });
  // Work or studies, by the start of a word; income from the full profile, for members only.
  const mba = (await d.browse(rohan, { ...f, job: "MBA" })).cards;
  assert.ok(mba.length > 0 && mba.every((c) => /MBA/.test(`${c.profession} ${c.education}`)), "MBA filter");
  assert.equal((await d.browse(rohan, { ...f, job: "ba" })).cards.filter((c) => !/\bB\.?A/i.test(`${c.profession} ${c.education}`)).length, 0, "a part inside a word matched");
  const rich = await d.browse(rohan, { ...f, minIncome: 20 });
  assert.ok(rich.total > 0 && rich.total < (await d.browse(rohan, f)).total, "income filter");
  assert.equal((await d.browse(arjun, { ...f, minIncome: 400 })).total, (await d.browse(arjun, f)).total, "a non-member can sort people by income");
  const ids = await run("browseIds", rohan, f);
  assert.ok(ids.length > 0);
  assert.equal((await d.browse(rohan, { ...f, ids: ids.slice(0, 2) })).cards.length, Math.min(2, ids.length));
  const prefs = (await d.getPrefs(ROHAN))!;
  assert.ok(Array.isArray(await run("suggestions", rohan, prefs)) && Array.isArray(await d.suggestions(arjun, prefs)));
  assert.equal(typeof (await run("countForPrefs", rohan, prefs)), "number");
  assert.equal((await run("viewProfile", rohan, PRIYA))!.kind, "full");
  assert.equal((await d.viewProfile(null, PRIYA))!.kind, "card");
  const ref = (await d.browse(null, f)).cards[0]!;
  assert.equal(await run("profileIdByRef", null, 999999), null);
  assert.ok(ref.id);
  await run("photoPathFor", ROHAN, PRIYA);
  await run("recordView", ROHAN, PRIYA);
  // Whom I opened: marked in lists, and left out by "Not opened yet", for me only.
  assert.ok((await run("openedIds", ROHAN)).has(PRIYA));
  assert.ok(!(await d.browse(rohan, { ...f, fresh: "1" })).cards.some((c) => c.id === PRIYA), "someone opened is still in 'Not opened yet'");
  assert.equal((await d.browse(null, { ...f, fresh: "1" })).total, (await d.browse(null, f)).total, "a visitor has opened nobody");
  await run("myViewers", ROHAN);
  assert.equal(typeof (await run("myViewCount", ARJUN)), "number");
  await run("viewedMeAt", ROHAN, PRIYA);
});

test("shortlist, compare, block, report", async () => {
  assert.equal(await run("setSaved", ROHAN, PRIYA, true), true);
  assert.ok((await run("savedIds", ROHAN)).has(PRIYA));
  assert.ok((await run("dbSavedIds", ROHAN)).includes(PRIYA));
  assert.ok((await run("myShortlist", ROHAN)).some((c) => c.id === PRIYA));
  assert.ok((await run("compareProfiles", ROHAN, [PRIYA, SNEHA])).length > 0);
  await run("reportProfile", ARJUN, SNEHA, "Asked for money");
  await d.reportProfile(ARJUN, SNEHA, "Again");
  const reports = await run("adminReports", TEAM);
  assert.equal(reports.length, 1);
  await run("adminResolveReport", TEAM, reports[0]!.id, false, "checked");
  assert.equal((await d.adminReports(TEAM)).length, 0);
  await run("blockProfile", KARAN, SNEHA);
  assert.equal((await run("myBlocks", KARAN)).length, 1);
  await run("unblockProfile", KARAN, SNEHA);
  assert.equal((await d.myBlocks(KARAN)).length, 0);
});

test("interest: send, take back, answer, phone after a match, activity", async () => {
  assert.ok((await run("interestsLeft", ROHAN)) > 0);
  assert.equal(await run("sendInterest", ROHAN, PRIYA, "Hello"), "sent");
  assert.equal(await d.sendInterest(ROHAN, PRIYA), "already");
  const sent = (await run("myInterests", ROHAN)).sent.find((r) => r.other_id === PRIYA)!;
  await run("withdrawInterest", ROHAN, sent.id);
  assert.ok(["sent", "resent"].includes(await d.sendInterest(ROHAN, PRIYA)));
  assert.ok((await run("pendingReceivedCount", PRIYA)) > 0);
  const got = (await d.myInterests(PRIYA)).received.find((r) => r.other_id === ROHAN)!;
  assert.equal(await run("answerInterest", PRIYA, got.id, true), ROHAN);
  await run("visiblePhones", ROHAN, [PRIYA, ADITI]);
  assert.ok((await d.visiblePhones(ROHAN, [ADITI])).get(ADITI), "a match's number");
  assert.ok((await run("myActivity", ROHAN)).length > 0);
  // A match who changes a line or closes the profile stays known to the other side; a block ends that, whoever set it.
  assert.deepEqual(await run("awayPeople", ROHAN, "match"), []);
  assert.equal(await d.setSaved(ROHAN, PRIYA, true), true);
  await d.setMyStatus(PRIYA, "hidden");
  assert.deepEqual(await d.awayPeople(ROHAN, "match"), [{ id: PRIYA, name: "Priya", updating: false }]);
  await d.setMyStatus(PRIYA, "pending_review");
  assert.equal((await d.awayPeople(ROHAN, "match"))[0]!.updating, true);
  assert.deepEqual((await d.awayPeople(ROHAN, "saved")).map((x) => x.name), ["Priya"]);
  assert.deepEqual(await d.awayPeople(ROHAN, "sent"), []);
  assert.deepEqual(await d.awayPeople(KARAN, "match"), []);
  await d.setSaved(ROHAN, PRIYA, false);
  await d.blockProfile(PRIYA, ROHAN);
  assert.deepEqual(await d.awayPeople(ROHAN, "match"), []);
  await d.unblockProfile(PRIYA, ROHAN);
  await d.adminReview(TEAM, PRIYA, "approved", null, [], null);
  // The block ended the match; the tests below need the two matched again.
  await d.sendInterest(ROHAN, PRIYA);
  await d.answerInterest(PRIYA, (await d.myInterests(PRIYA)).received.find((r) => r.other_id === ROHAN)!.id, true);
});

test("paying: order, UPI, plan, call back", async () => {
  await run("recordOrder", ARJUN, "mock", `ps_${"a".repeat(32)}`, 249900, "setu_sathi");
  assert.equal((await run("getOrder", `ps_${"a".repeat(32)}`))!.user_id, ARJUN);
  assert.equal(await run("completeOrder", `ps_${"a".repeat(32)}`), ARJUN);
  await d.recordOrder(KARAN, "mock", `ps_${"b".repeat(32)}`, 49900, "silver");
  await run("markOrderFailed", `ps_${"b".repeat(32)}`);
  await run("recordUpiClaim", KARAN, `ps_${"c".repeat(32)}`, 49900, "123456789012", "silver");
  assert.equal((await run("myUpiClaim", KARAN))!.utr, "123456789012");
  const q = await run("adminUpiQueue", TEAM);
  assert.equal(q.length, 1);
  assert.equal(await run("adminReviewUpi", TEAM, q[0]!.order, true, null), KARAN);
  assert.equal(await run("addCallback", ARJUN), true);
  assert.ok(await run("myOpenCallback", ARJUN));
  const calls = await run("adminCallbacks", TEAM);
  await run("adminCallbackDone", TEAM, calls[0]!.id);
  assert.equal(await d.myOpenCallback(ARJUN), null);
});

test("the team: queue, sending back, search, and a full copy of a member's data", async () => {
  assert.ok((await run("adminQueue", TEAM)).some((p) => p.id === ANIKET));
  assert.equal(await d.adminReview(TEAM, ANIKET, "draft", null, ["about"], "A little more, please."), "sent_back");
  await run("setMyStatus", ANIKET, "pending_review");
  assert.equal((await d.adminQueue(TEAM)).find((p) => p.id === ANIKET)!.asked!.message, "A little more, please.");
  await run("adminBabaToday");
  const x = await run("myDataExport", ROHAN, "rohan@premsetu.test");
  assert.ok(JSON.stringify(x).includes("Rohan Mehta"));
});

test("kundali and Jyotish Baba: birth details, scores, questions a day, saved readings", async () => {
  const s = await import("../../lib/astro/store.ts");
  const b = await import("../../lib/astro/baba.ts");
  await s.saveMyBirth(KARAN, { time: "06:45", place: "delhi" });
  assert.equal((await s.myBirth(KARAN))?.place, "delhi");
  assert.ok((await s.gunaScores(ROHAN, [ADITI, SNEHA])).size > 0);
  const v = await who(KARAN);
  const before = await b.askedToday(KARAN);
  assert.equal(await b.takeQuestion(v), true);
  assert.equal(await b.askedToday(KARAN), before + 1);
  await b.giveBack(KARAN);
  assert.equal(await b.askedToday(KARAN), before);
  assert.equal(await b.savedReading(KARAN, "k1", "en"), null);
  await b.saveReading(KARAN, "k1", "en", "A calm year.");
  await b.saveReading(KARAN, "k1", "en", "A calm and busy year.");
  assert.equal(await b.savedReading(KARAN, "k1", "en"), "A calm and busy year.");
});

test("every email: the site's own queries find the right person and nothing fails", async () => {
  const n = await import("../../lib/notify.ts");
  const { OUTBOX } = await import("../../lib/mail.ts");
  const { asOwner } = await import("../../lib/db.ts");
  const { readFile } = await import("node:fs/promises");
  const lines = async () => (await readFile(OUTBOX, "utf8").catch(() => "")).trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as { to: string; subject: string });
  const start = (await lines()).length;
  const errors: string[] = [];
  const keep = console.error;
  console.error = (...x: unknown[]) => { errors.push(x.map(String).join(" ")); };
  try {
    await n.notifySafely("match", ROHAN, PRIYA);
    await n.notifySecuritySafely("password", ROHAN);
    await n.notifyMemberSafely(ARJUN);
    await n.notifyReviewSafely(ANIKET, "sent_back");
    await n.notifyUpiClaimSafely(KARAN, "123456789012", 49900);
    await n.notifyCallbackSafely(ARJUN);
    await d.reportProfile(ARJUN, ADITI, "Rude messages");
    await n.notifyTeamSafely("report");
    // The daily job: an interest that waited two days, a plan that ends in five, and a new face for someone who asked for the weekly email.
    await d.sendInterest(ROHAN, SNEHA);
    await asOwner((q) => q(`update public.interests set created_at = now() - interval '2 days' where to_id = $1 and status = 'pending'`, [SNEHA]));
    await asOwner((q) => q(`update public.memberships set plan_until = now() + interval '5 days' where user_id = $1`, [ARJUN]));
    await d.savePrefs(ROHAN, { ageMin: 18, ageMax: 60, religions: [], states: [], marital: [], noManglik: false, minHeight: null, community: null, vegOnly: false });
    await d.setEmailPrefs(ROHAN, true, true);
    await asOwner((q) => q(`insert into public.audit_log (actor_id, action, target_id, detail) values ($1, 'profile.status', $2, '{"status":"approved"}')`, [TEAM, id(2004)]));
    await asOwner((q) => q(`delete from public.interests where $1 in (from_id, to_id) and $2 in (from_id, to_id)`, [ROHAN, id(2004)]));
    const sent = await n.sendDaily();
    assert.ok(sent.interest >= 1 && sent.plans === 1 && sent.people >= 1, JSON.stringify(sent));
    assert.deepEqual(await n.sendDaily(), { interest: 0, plans: 0, people: 0 }, "nothing goes twice");
  } finally { console.error = keep; }
  assert.deepEqual(errors, []);
  const subjects = (await lines()).slice(start).map((m) => `${m.to.split("@")[0]}: ${m.subject}`);
  for (const x of ["rohan: You and Priya both said yes", "rohan: Your PremSetu password was changed", "arjun: Your PremSetu membership is on", "aniket: Your PremSetu profile needs a small change",
    "team: UPI payment to check: 123456789012", "team: Call back: PS10002", "team: A profile was reported"]) assert.ok(subjects.includes(x), `${x}\n${subjects.join("\n")}`);
});

test("no function was left out", () => {
  const skip = new Set(["missingFields"]); // not a query
  const all = Object.entries(d).filter(([k, f]) => typeof f === "function" && !skip.has(k)).map(([k]) => k);
  assert.deepEqual(all.filter((k) => !ran.has(k)), [], "call the new function in one of the tests above");
});
