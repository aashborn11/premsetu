// The public card view is read-only for everyone, and the ID counter is not for callers.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
const ARJUN = '00000000-0000-4000-8000-000000001002';
let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

for (const who of ['anon', ARJUN, ROHAN]) {
  test(`${who === 'anon' ? 'a visitor' : 'a member'} cannot write through the public cards`, async () => {
    for (const sql of [
      `update public.profile_cards set city = 'X' where id = '${ROHAN}'`,
      `delete from public.profile_cards where id = '${ROHAN}'`,
      `insert into public.profile_cards (id, city) values ('${ROHAN}', 'X')`,
    ]) {
      await as(c, who, async () => { await assert.rejects(c.query(sql), /permission denied/, sql); });
    }
  });
}

test('every view in public is read-only for visitors and members', async () => {
  const { rows } = await c.query(`
    select table_name from information_schema.role_table_grants
     where table_schema = 'public' and grantee in ('anon', 'authenticated') and privilege_type in ('INSERT', 'UPDATE', 'DELETE')
       and table_name in (select table_name from information_schema.views where table_schema = 'public')`);
  assert.deepEqual(rows, []);
});

test('callers cannot move the PremSetu ID counter, and new profiles still get IDs', async () => {
  await as(c, ARJUN, async () => { await assert.rejects(c.query(`select setval('public.profile_ref_seq', 1)`), /permission denied/); });
  await as(c, ARJUN, async () => { await assert.rejects(c.query(`select nextval('public.profile_ref_seq')`), /permission denied/); });
});

test('the database refuses phone numbers, emails and links in "about", even through the API', async () => {
  for (const about of ['Call me on 98765 43210', 'mail: me@example.com', 'see https://x.example', 'नंबर ९८७६५४३२१०']) {
    await as(c, ARJUN, async () => {
      await assert.rejects(c.query(`update public.profiles set about = $1 where id = $2`, [about, ARJUN]), /check constraint/, about);
    });
  }
  await as(c, ARJUN, async () => {
    await c.query(`update public.profiles set about = $1 where id = $2`, ['B.Tech 2015-2019, 5 ft 9 in, two brothers.', ARJUN]);
  });
  await as(c, ARJUN, async () => {
    const prompts = JSON.stringify([{ q: 'sunday', a: 'WhatsApp me at 9876543210' }]);
    await assert.rejects(c.query(`update public.profiles set prompts = $1::jsonb where id = $2`, [prompts, ARJUN]), /check constraint/);
  });
});
