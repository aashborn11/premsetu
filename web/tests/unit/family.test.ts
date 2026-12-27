// "Ask the family" (Round 412): the site's own functions against the demo database.
import { test } from "node:test";
import assert from "node:assert/strict";

Object.assign(process.env, { PREMSETU_MODE: "local", PREMSETU_DEMO: "1", DATABASE_URL: "pglite", SESSION_SECRET: "test-only-secret-0123456789-0123456789-0123456789", SITE_URL: "http://localhost:3000", PAYMENT_PROVIDER: "mock", ADMIN_EMAIL: "team@premsetu.test" });
const id = (n: number) => `00000000-0000-4000-8000-00000000${n}`;
const ROHAN = id(1001), ADITI = id(2001), RITU = id(2010), PRIYA = id(2003), ARJUN = id(1002);
const mummy = { key: "11111111-1111-4111-8111-111111111111", name: "Mummy" };

test("a link opens the shortlist with public facts only, takes answers, and ends", async () => {
  const f = await import("../../lib/family.ts"), d = await import("../../lib/data.ts");
  await d.setSaved(ADITI, ROHAN, true);
  assert.equal(await f.myFamilyLink(ADITI), null);
  const token = await f.openFamilyLink(ADITI);
  assert.match(token, f.TOKEN);
  assert.equal(await f.openFamilyLink(ADITI), token, "the same link while it works");
  assert.equal((await f.myFamilyLink(ADITI))!.token, token);

  const page = (await f.familyPage(token, null))!;
  assert.equal(page.name, "Aditi");
  assert.deepEqual(page.people, [{ id: ROHAN, name: "Rohan", gender: "male", age: page.people[0]!.age, city: "Pune", state: "Maharashtra", religion: "Hindu", profession: "Software engineer", answer: null }]);

  assert.equal(await f.castFamilyVote(token, ROHAN, mummy, "yes"), true);
  assert.equal((await f.familyPage(token, mummy.key))!.people[0]!.answer, "yes");
  assert.equal(await f.castFamilyVote(token, ROHAN, mummy, "talk"), true);
  assert.deepEqual((await f.familyVotes(ADITI)).get(ROHAN), [{ person_id: ROHAN, voter: "Mummy", answer: "talk" }]);
  assert.equal((await f.familyVotes(ROHAN)).get(ROHAN), undefined, "nobody else reads them");
  assert.deepEqual((await f.familyNews(ADITI)).map(({ voter, answers }) => ({ voter, answers })), [{ voter: "Mummy", answers: [{ id: ROHAN, name: "Rohan", answer: "talk" }] }]);
  assert.ok(!(await f.familyNews(ROHAN)).some((x) => x.answers.some((y) => y.id === ROHAN)), "their news stays theirs");
  await f.castFamilyVote(token, ROHAN, mummy, "talk");
  assert.equal((await f.familyVotes(ADITI)).size, 0, "the same answer again takes it back");

  assert.equal(await f.castFamilyVote(token, ARJUN, mummy, "yes"), false, "only people on the list");
  assert.equal(await f.castFamilyVote(token, ROHAN, { ...mummy, name: "98765 43210" }, "yes"), false, "a number is not a name");
  assert.equal(await f.castFamilyVote("x".repeat(24), ROHAN, mummy, "yes"), false);
  for (let i = 0; i < 12; i++) assert.equal(await f.castFamilyVote(token, ROHAN, { key: `22222222-2222-4222-8222-2222222222${10 + i}`, name: "Didi" }, "no"), true);
  assert.equal(await f.castFamilyVote(token, ROHAN, mummy, "yes"), false, "twelve family members are enough");

  await d.blockProfile(ADITI, ROHAN);
  assert.deepEqual((await f.familyPage(token, null))!.people, [], "someone blocked is not shown");
  await f.endFamilyLink(ADITI);
  assert.equal(await f.familyPage(token, null), null);
  assert.equal((await f.familyVotes(ADITI)).size, 0);
});

test("the demo's sample link works, and names are letters only", async () => {
  const f = await import("../../lib/family.ts"), c = await import("../../lib/family-cookie.ts");
  const page = (await f.familyPage("demo-family-of-rohan-link", null))!;
  assert.equal(page.people[0]!.id, RITU);
  assert.ok(!page.people.some((p) => p.id === PRIYA));
  for (const ok of ["Mummy", "मम्मी", "Bua ji", "D'Souza"]) assert.ok(f.VOTER.test(ok), ok);
  for (const bad of ["", " ", "9876543210", "a@b.c", "www.x.com/1", "x".repeat(25), "<b>"]) assert.ok(!f.VOTER.test(bad), bad);
  const jar = (value: string) => ({ get: () => ({ value }) });
  assert.deepEqual(c.readFamilyCookie(jar(`${mummy.key}:Mummy`)), mummy);
  assert.equal(c.readFamilyCookie(jar(`nope:Mummy`)), null);
  assert.equal(c.readFamilyCookie(jar(`${mummy.key}:<script>`)), null);
});
