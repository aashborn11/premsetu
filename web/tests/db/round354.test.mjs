// Family details on profiles: members can read them on live profiles, the owner edits them, bad values are refused,
// and a change to a live profile sends it back to review.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001'; // live, member
const ARJUN = '00000000-0000-4000-8000-000000001002';
const ADITI = '00000000-0000-4000-8000-000000002001'; // live, member
let db; let c;

before(async () => {
  db = await startDb({ seed: true }); c = db.client;
  await c.query(`update public.profiles set father_work = 'Retired teacher', mother_work = 'Homemaker', brothers = 1, sisters = 2 where id = $1`, [ADITI]);
});
after(async () => { await db?.stop(); });

test('a signed-in member can read family details on a live profile', async () => {
  await as(c, ROHAN, async () => {
    const r = (await c.query(`select father_work, mother_work, brothers, sisters from public.profiles where id = $1`, [ADITI])).rows[0];
    assert.deepEqual(r, { father_work: 'Retired teacher', mother_work: 'Homemaker', brothers: 1, sisters: 2 });
  });
});

test('visitors who are not signed in cannot read them', async () => {
  await as(c, 'anon', async () => {
    await assert.rejects(c.query(`select father_work from public.profiles`), /permission denied/);
  });
});

test('bad values are refused by the database', async () => {
  for (const sql of [
    `update public.profiles set brothers = 10 where id = auth.uid()`,
    `update public.profiles set sisters = -1 where id = auth.uid()`,
    `update public.profiles set father_work = repeat('a', 61) where id = auth.uid()`,
    `update public.profiles set mother_work = '' where id = auth.uid()`,
    `update public.profiles set father_work = 'call 9876543210' where id = auth.uid()`,
    `update public.profiles set mother_work = 'mail me a@b.co' where id = auth.uid()`,
  ]) {
    await as(c, ARJUN, async () => { await assert.rejects(c.query(sql), /check constraint|violates/, sql); });
  }
});

test('someone else cannot change your family details', async () => {
  await as(c, ARJUN, async () => {
    const r = await c.query(`update public.profiles set brothers = 3 where id = $1`, [ADITI]);
    assert.equal(r.affectedRows ?? r.rowCount ?? 0, 0);
  });
  const r = (await c.query(`select brothers from public.profiles where id = $1`, [ADITI])).rows[0];
  assert.equal(r.brothers, 1);
});

test('changing them on a live profile sends it back for review', async () => {
  await as(c, ROHAN, async () => {
    await c.query(`update public.profiles set father_work = 'Farmer', brothers = 0 where id = auth.uid()`);
    const r = (await c.query(`select status, father_work from public.profiles where id = auth.uid()`)).rows[0];
    assert.equal(r.father_work, 'Farmer');
    assert.equal(r.status, 'pending_review');
  });
});
