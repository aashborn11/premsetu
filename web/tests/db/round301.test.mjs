// PremSetu IDs: given by the database, unique, and never chosen or changed by a member.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

const refOf = async (id) => (await c.query('select ref, status from public.profiles where id = $1', [id])).rows[0];

test('every profile has its own ID', async () => {
  await as(c, 'service', async () => {
    const { rows } = await c.query('select count(*)::int as n, count(distinct ref)::int as d, min(ref) as lo from public.profiles');
    assert.ok(rows[0].n > 5);
    assert.equal(rows[0].n, rows[0].d);
    assert.ok(rows[0].lo >= 10001);
  });
});

test('a member cannot change their ID, and trying does not send the profile back to review', async () => {
  const before = await as(c, 'service', () => refOf(ROHAN));
  // Each `as` step is rolled back at its end, so the try and the check share one step.
  const now = await as(c, ROHAN, async () => {
    const r = await c.query('update public.profiles set ref = 77 where id = $1', [ROHAN]);
    assert.equal(r.affectedRows ?? r.rowCount ?? 1, 1, 'the update did not reach the row');
    return refOf(ROHAN);
  });
  assert.equal(now.ref, before.ref);
  assert.equal(now.status, before.status);
});

test('visitors find live profiles by ID through the public cards', async () => {
  const { ref } = await as(c, 'service', () => refOf(ROHAN));
  await as(c, 'anon', async () => {
    const { rows } = await c.query('select id from public.profile_cards where ref = $1', [ref]);
    assert.deepEqual(rows.map((r) => r.id), [ROHAN]);
  });
});
