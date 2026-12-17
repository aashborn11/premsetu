// Round 14: "active today / this week": coarse, members only, no direct access.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001'; // member
const KARAN = '00000000-0000-4000-8000-000000001003'; // not a member
const SNEHA = '00000000-0000-4000-8000-000000002002';
const PRIYA = '00000000-0000-4000-8000-000000002003';

let db, c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });
const one = async (sql, p = []) => (await c.query(sql, p)).rows[0];
const days = (pid) => one(`select public.active_days($1) as d`, [pid]).then((r) => r.d);

test('signing in marks today; members see a number of days, non-members see nothing', async () => {
  await as(c, SNEHA, async () => {
    await c.query(`select public.touch_active()`);
    await c.query(`select public.touch_active()`); // twice a day is fine
    assert.equal(await days(SNEHA), 0, 'owner cannot see own activity');
    await c.query(`set local role postgres`);
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [ROHAN]);
    await c.query(`set local role authenticated`);
    assert.equal(await days(SNEHA), 0, 'a member does not see "active today"');
    await c.query(`set local role postgres`);
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [KARAN]);
    await c.query(`set local role authenticated`);
    assert.equal(await days(SNEHA), null, 'a non-member sees activity');
  });
});

test('older than two weeks shows nothing; the exact date is never readable', async () => {
  await c.query(`insert into activity (id, last_active) values ($1, current_date - 30) on conflict (id) do update set last_active = excluded.last_active`, [PRIYA]);
  await as(c, ROHAN, async () => {
    assert.equal(await days(PRIYA), null, 'a month-old visit is shown');
  });
  await as(c, ROHAN, () => assert.rejects(c.query(`select * from activity`), /permission denied/));
  await as(c, ROHAN, () => assert.rejects(c.query(`update activity set last_active = current_date where id = $1`, [ROHAN]), /permission denied/));
  await as(c, 'anon', () => assert.rejects(c.query(`select public.active_days($1)`, [PRIYA]), /permission denied/));
  await as(c, 'anon', () => assert.rejects(c.query(`select public.touch_active()`), /permission denied/));
});

test('touching activity never sends a live profile back to review', async () => {
  await as(c, ROHAN, async () => {
    await c.query(`select public.touch_active()`);
    const p = await one(`select status from profiles where id = $1`, [ROHAN]);
    assert.equal(p.status, 'approved');
  });
});
