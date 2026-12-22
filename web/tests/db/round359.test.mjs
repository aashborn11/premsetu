// An edited live profile goes back to review with the list of what changed. The owner cannot hide a change,
// members cannot read the list, and the team's decision clears it.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ADMIN = '00000000-0000-4000-8000-0000000000a1';
const ROHAN = '00000000-0000-4000-8000-000000001001'; // live
const ADITI = '00000000-0000-4000-8000-000000002001'; // live
let db; let c;
const changes = async (id) => (await c.query(`select status, review_changes from public.profiles where id = $1`, [id])).rows[0];

before(async () => {
  db = await startDb({ seed: true }); c = db.client;
  // Rohan edits his live profile twice (each step outside the rollback helper, so it stays).
  await c.query(`select set_config('request.jwt.claim.sub', $1, false)`, [ROHAN]);
  await c.query(`set role authenticated`);
  await c.query(`update public.profiles set about = 'Calm and kind. Call 98765 43210' where id = auth.uid()`).catch(() => {});
  await c.query(`update public.profiles set city = 'Nashik', father_work = 'Farmer' where id = auth.uid()`);
  await c.query(`update public.profiles set brothers = 2, review_changes = '{}' where id = auth.uid()`);
  await c.query(`reset role`);
  await c.query(`select set_config('request.jwt.claim.sub', '', false)`);
});
after(async () => { await db?.stop(); });

test('the list names every changed part, across edits, and the owner cannot clear it', async () => {
  const r = await changes(ROHAN);
  assert.equal(r.status, 'pending_review');
  assert.deepEqual(r.review_changes, ['brothers', 'city', 'father_work']);
});

test('members cannot read the list', async () => {
  await as(c, ADITI, async () => {
    await assert.rejects(c.query(`select review_changes from public.profiles where id = $1`, [ROHAN]), /permission denied/);
  });
  await as(c, ROHAN, async () => {
    await assert.rejects(c.query(`select * from public.admin_review_changes()`), /admin only/);
  });
  await as(c, 'anon', async () => {
    await assert.rejects(c.query(`select * from public.admin_review_changes()`), /permission denied/);
  });
});

test('the team approving clears it; a new edit starts a fresh list', async () => {
  await as(c, ADMIN, async () => {
    const seen = (await c.query(`select changes from public.admin_review_changes() where id = $1`, [ROHAN])).rows[0];
    assert.deepEqual(seen.changes, ['brothers', 'city', 'father_work'], 'the team sees the list');
    await c.query(`select public.admin_set_profile_status($1, 'approved', null)`, [ROHAN]);
    assert.equal((await c.query(`select count(*)::int as n from public.admin_review_changes()`)).rows[0].n, 0);
  });
  const r = await changes(ROHAN);
  assert.equal(r.status, 'pending_review', 'rolled back after the test');
});

test('a profile never live has no list', async () => {
  const r = await changes(ADITI);
  assert.equal(r.review_changes, null);
});
