// Round 7 rules: wrong-password limit.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ARJUN = '00000000-0000-4000-8000-000000001002';
const KEY = 'a'.repeat(64);

let db, c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });
const one = async (sql, p = []) => (await c.query(sql, p)).rows[0];

test('five wrong passwords lock the email; a right one clears the count', async () => {
  await as(c, 'service', async () => {
    assert.equal((await one('select public.login_allowed($1) as ok', [KEY])).ok, true);
    for (let i = 0; i < 4; i++) await c.query('select public.note_login($1, false)', [KEY]);
    assert.equal((await one('select public.login_allowed($1) as ok', [KEY])).ok, true, 'locked too early');
    await c.query('select public.note_login($1, false)', [KEY]);
    assert.equal((await one('select public.login_allowed($1) as ok', [KEY])).ok, false, 'not locked after 5');
    assert.equal((await one('select public.login_allowed($1) as ok', ['b'.repeat(64)])).ok, true, 'other emails affected');
    await c.query("update login_failures set at = now() - interval '16 minutes'");
    assert.equal((await one('select public.login_allowed($1) as ok', [KEY])).ok, true, 'still locked after 15 minutes');
    await c.query('select public.note_login($1, false)', [KEY]);
    await c.query('select public.note_login($1, true)', [KEY]);
    assert.equal((await one('select count(*)::int as n from login_failures where key = $1', [KEY])).n, 0);
  });
});

test('visitors and members cannot read, write or call the login limit', async () => {
  for (const who of ['anon', ARJUN]) {
    await as(c, who, async () => {
      await assert.rejects(c.query('select * from login_failures'), /permission denied/);
    });
    await as(c, who, async () => {
      await assert.rejects(c.query('select public.note_login($1, true)', [KEY]), /permission denied/);
    });
    await as(c, who, async () => {
      await assert.rejects(c.query('select public.login_allowed($1)', [KEY]), /permission denied/);
    });
  }
});
