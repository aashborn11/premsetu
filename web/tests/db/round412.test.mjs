// Ask the family (Round 412): only the server writes; a member reads only their own link and answers.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
const ADITI = '00000000-0000-4000-8000-000000002001';
let db; let c;
before(async () => {
  db = await startDb({ seed: true }); c = db.client;
  await c.query(`insert into public.family_links (user_id, token) values ($1, 'aditis-private-family-link')`, [ADITI]);
  await c.query(`insert into public.family_votes (user_id, person_id, voter_key, voter, answer) values ($1, $2, gen_random_uuid(), 'Mummy', 'yes')`, [ADITI, ROHAN]);
});
after(async () => { await db?.stop(); });

test('the owner reads the link and answers; the person judged, others and visitors read nothing', async () => {
  await as(c, ADITI, async () => {
    assert.equal((await c.query('select token from public.family_links')).rows.length, 1);
    assert.equal((await c.query('select voter from public.family_votes')).rows[0].voter, 'Mummy');
  });
  await as(c, ROHAN, async () => {
    assert.equal((await c.query('select 1 from public.family_links')).rows.length, 0);
    assert.equal((await c.query('select 1 from public.family_votes')).rows.length, 0, 'never learns what a family said');
  });
  for (const t of ['family_links', 'family_votes']) await as(c, 'anon', async () => { await assert.rejects(c.query(`select 1 from public.${t}`), /permission denied/); });
});

test('nobody writes through the API, not even the owner', async () => {
  for (const sql of [`insert into public.family_votes (user_id, person_id, voter_key, voter, answer) values ('${ADITI}', '${ROHAN}', gen_random_uuid(), 'Papa', 'yes')`,
    `update public.family_links set expires_at = now() + interval '9 years'`, 'delete from public.family_votes']) {
    await as(c, ADITI, async () => { await assert.rejects(c.query(sql), /permission denied/); });
  }
});

test('short tokens and odd answers are refused; deleting an account removes all of it', async () => {
  await assert.rejects(c.query(`update public.family_links set token = 'short'`), /check constraint/);
  await assert.rejects(c.query(`update public.family_votes set answer = 'maybe'`), /check constraint/);
  await c.query(`delete from auth.users where id = $1`, [ADITI]);
  assert.equal((await c.query('select (select count(*) from public.family_links)::int + (select count(*) from public.family_votes)::int as n')).rows[0].n, 0);
});
