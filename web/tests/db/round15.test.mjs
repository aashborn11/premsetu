// Round 15: email settings belong to their owner, and only on_interest can be written.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
const SNEHA = '00000000-0000-4000-8000-000000002002';

let db, c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

test('a person can turn their own emails off, and nobody else can', async () => {
  await as(c, ROHAN, async () => {
    await c.query(`insert into email_prefs (id, on_interest) values (auth.uid(), false)
                   on conflict (id) do update set on_interest = excluded.on_interest`);
    const r = await c.query(`select on_interest from email_prefs`);
    assert.deepEqual(r.rows, [{ on_interest: false }]);
  });
  await as(c, ROHAN, () => assert.rejects(
    c.query(`insert into email_prefs (id, on_interest) values ($1, false)`, [SNEHA]), /row-level security/));
});

test("another person's setting is invisible and untouchable; extra columns cannot be written", async () => {
  await c.query(`insert into email_prefs (id, on_interest) values ($1, true)`, [SNEHA]);
  await as(c, ROHAN, async () => {
    assert.equal((await c.query(`select * from email_prefs where id = $1`, [SNEHA])).rows.length, 0);
    const r = await c.query(`update email_prefs set on_interest = false where id = $1`, [SNEHA]);
    assert.equal(r.rowCount, 0);
  });
  await as(c, SNEHA, () => assert.rejects(
    c.query(`update email_prefs set updated_at = now() - interval '1 year'`), /permission denied/));
  await as(c, 'anon', () => assert.rejects(c.query(`select * from email_prefs`), /permission denied/));
});
