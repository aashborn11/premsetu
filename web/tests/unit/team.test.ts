// Runs every function of lib/team.ts against the demo's real database, as the site calls it: the team gets its lists, a member gets
// refused, and on the demo the open team account cannot read a real person's phone number.
import { test, before } from "node:test";
import assert from "node:assert/strict";

Object.assign(process.env, { PREMSETU_MODE: "local", PREMSETU_DEMO: "1", DATABASE_URL: "pglite", SESSION_SECRET: "test-only-secret-0123456789-0123456789-0123456789", SITE_URL: "http://localhost:3000", PAYMENT_PROVIDER: "mock", ADMIN_EMAIL: "team@premsetu.test" });
type Team = typeof import("../../lib/team.ts");
let t: Team;
before(async () => { t = await import("../../lib/team.ts"); });
const id = (n: string) => `00000000-0000-4000-8000-00000000${n}`;
const [TEAM, ROHAN, ARJUN, NEW] = [id("00a1"), id("1001"), id("1002"), "7b0e8c1e-1111-4222-8333-444455556666"];

test("people: every list agrees with its number, search finds names, phones and IDs, wildcards are plain text", async () => {
  const n = await t.adminNumbers(TEAM);
  const { GROUPS } = await import("../../lib/team-words.ts");
  for (const [g] of GROUPS) assert.equal((await t.adminPeople(TEAM, { group: g, page: 1 }))[0]?.total ?? 0, n[g], g);
  assert.equal(n.live, n.brides + n.grooms);
  const find = async (q: string) => (await t.adminPeople(TEAM, { group: "all", q, page: 1 })).map((r) => r.full_name);
  assert.deepEqual(await find("aditi"), ["Aditi Sharma"]);
  assert.deepEqual(await find("00000 00011"), ["Aditi Sharma"]);
  assert.equal((await find("PS10001"))[0], "Rohan Mehta");
  assert.deepEqual(await find("%%"), []);
  assert.ok((await t.adminPeople(TEAM, { group: "all", gender: "female", page: 1 })).every((r) => r.gender === "female"));
});

test("one person: checks, notes, cash, refund, and the log of it all", async () => {
  await t.adminSetCheck(TEAM, ARJUN, "visit", true);
  await t.adminSetCheck(TEAM, ARJUN, "call", false);
  await t.adminAddNote(TEAM, ARJUN, "  Call after 6  ");
  assert.equal(await t.adminRecordPayment(TEAM, ARJUN, "gold", 99900, "Receipt 12"), true);
  let p = (await t.adminPerson(TEAM, ARJUN))!;
  assert.ok(p.done.visit && !p.done.call && p.done.id);
  assert.equal(p.notes[0]!.body, "Call after 6");
  assert.ok(p.member && p.plan === "gold" && p.payments[0]!.provider === "office");
  assert.equal(await t.adminRecordPayment(TEAM, ARJUN, "registration", 9900, null), false, "the fee is paid once");
  assert.ok(!(await t.adminChecks(TEAM, [ARJUN])).get(ARJUN)!.has("call"));
  const month = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
  assert.ok((await t.adminMoney(TEAM, month)).rows.some((r) => r.order === p.payments[0]!.order && !r.refunded));
  await t.adminRefund(TEAM, p.payments[0]!.order, "Paid twice");
  await t.adminRemoveNote(TEAM, p.notes[0]!.id);
  p = (await t.adminPerson(TEAM, ARJUN))!;
  assert.ok(!p.member && p.payments[0]!.refunded && p.notes.length === 0);
  assert.ok((await t.adminMoney(TEAM, month)).months[0]!.refunded >= 99900);
  const { logText } = await import("../../lib/team-words.ts");
  const words = (await t.adminLog(TEAM, { person: ARJUN })).map((a) => logText(a.action, a.detail).title);
  for (const w of ["Refund recorded", "Note removed", "Note added", "Payment recorded by hand", "Check unticked", "Check ticked"]) assert.ok(words.includes(w), w);
  assert.ok((await t.adminLog(TEAM, { teamOnly: true, page: 1, size: 3 })).every((a) => a.who === "Team"));
});

test("members and visitors get nothing", async () => {
  for (const who of [ROHAN, null as unknown as string]) {
    for (const call of [() => t.adminNumbers(who), () => t.adminPeople(who, { group: "all", page: 1 }), () => t.adminPerson(who, ARJUN), () => t.adminLog(who, {}),
      () => t.adminSetCheck(who, who ?? ARJUN, "id", true), () => t.adminAddNote(who, ARJUN, "x"), () => t.adminRemoveNote(who, ARJUN),
      () => t.adminRecordPayment(who, who ?? ARJUN, "gold", 1, null), () => t.adminRefund(who, "ps_x", null)]) await assert.rejects(call, /admin only|permission denied/);
  }
  assert.deepEqual(await t.adminMoney(ROHAN, "2026-12"), { rows: [], months: [] });
});

test("on the demo, a person who signed up with their own number is not shown to the open team account", async () => {
  const { asOwner, asUser } = await import("../../lib/db.ts");
  const { createProfile } = await import("../../lib/data.ts");
  await asOwner((q) => q(`insert into auth.users (id, email) values ($1, 'real@premsetu.test')`, [NEW]));
  await createProfile(NEW, { fullName: "Nila Rao", gender: "female", seeking: "male", dateOfBirth: "1996-02-03", phone: "+919811122233", managedBy: "self" });
  const p = (await t.adminPerson(TEAM, NEW))!;
  assert.equal(p.phone, null);
  assert.equal(p.contact_hidden, true);
  assert.deepEqual(await t.adminPeople(TEAM, { group: "all", q: "98111 22233", page: 1 }), []);
  assert.deepEqual(await asUser(TEAM, (q) => q(`select phone from public.profile_contacts where id = $1`, [NEW])), []);
  assert.equal((await t.adminPerson(TEAM, ROHAN))!.contact_hidden, false);
});

test("a sample person's number, which cannot exist, still saves on a test copy", async () => {
  const { phone } = await import("../../lib/validation");
  for (const x of ["00000 00002", "+91 00000 00002"]) assert.equal(phone.parse(x), "+910000000002", x);
  assert.equal(phone.safeParse("00001 00002").success, false);
});
