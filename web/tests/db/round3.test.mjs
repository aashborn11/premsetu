// Round 3 rules: partner preferences and "profile created by".
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001'; // member, approved, has prefs
const ARJUN = '00000000-0000-4000-8000-000000001002';
const ADITI = '00000000-0000-4000-8000-000000002001'; // made by a parent

let db, c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });
const rows = async (sql, p = []) => (await c.query(sql, p)).rows;

test('preferences are private to their owner', async () => {
  await as(c, ARJUN, async () => {
    assert.equal((await rows('select * from partner_prefs')).length, 0, 'cannot read others');
    await assert.rejects(
      c.query('insert into partner_prefs (id) values ($1)', [ROHAN]), /row-level security/);
  });
  await as(c, ARJUN, async () => {
    await c.query('insert into partner_prefs (id, age_min, age_max) values ($1, 25, 30)', [ARJUN]);
    assert.equal((await rows('select * from partner_prefs')).length, 1);
  });
});

test('preferences must make sense: 18-80, lower not above upper', async () => {
  for (const [lo, hi] of [[17, 30], [30, 25], [20, 90]]) {
    await as(c, ARJUN, async () => {
      await assert.rejects(c.query('insert into partner_prefs (id, age_min, age_max) values ($1, $2, $3)', [ARJUN, lo, hi]), /check/);
    });
  }
});

test('changing preferences does not send a live profile back to review', async () => {
  await as(c, ROHAN, async () => {
    await c.query('update partner_prefs set age_max = 40 where id = $1', [ROHAN]);
    const [p] = await rows('select status from profiles where id = $1', [ROHAN]);
    assert.equal(p.status, 'approved');
  });
});

test('who made the profile is part of the profile, and changing it means review again', async () => {
  await as(c, ROHAN, async () => {
    const [a] = await rows('select managed_by from profiles where id = $1', [ADITI]);
    assert.equal(a.managed_by, 'parent');
    await c.query(`update profiles set managed_by = 'sibling' where id = $1`, [ROHAN]);
    const [p] = await rows('select status from profiles where id = $1', [ROHAN]);
    assert.equal(p.status, 'pending_review');
  });
});

test('partner_prefs has row level security on', async () => {
  const r = await rows(`select relrowsecurity from pg_class where relname = 'partner_prefs'`);
  assert.equal(r[0].relrowsecurity, true);
});
