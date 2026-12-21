// Birth details stay private; the AI allowance can only be taken by the server.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
const ADITI = '00000000-0000-4000-8000-000000002001';
let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

test('a member, even a match, cannot read another person\'s birth details', async () => {
  await as(c, ROHAN, async () => {
    const ids = (await c.query('select user_id from public.birth_details')).rows.map((r) => r.user_id);
    assert.deepEqual(ids, [ROHAN]);
  });
  await as(c, 'anon', async () => {
    await assert.rejects(c.query('select * from public.birth_details'), /permission denied/);
  });
});

test('nobody can write birth details for someone else', async () => {
  await as(c, ROHAN, async () => {
    await assert.rejects(c.query(`insert into public.birth_details (user_id, birth_place) values ($1, 'delhi') on conflict (user_id) do update set birth_place = 'delhi'`, [ADITI]), /row-level security|permission/);
  });
});

test('birth place must be a plain id (no free text)', async () => {
  await as(c, ROHAN, async () => {
    await assert.rejects(c.query(`update public.birth_details set birth_place = '<script>' where user_id = $1`, [ROHAN]), /check constraint/);
  });
});

test('members cannot take or reset AI questions themselves; the server can, up to the limit', async () => {
  await as(c, ROHAN, async () => {
    await assert.rejects(c.query(`select public.astro_take($1, 999)`, [ROHAN]), /permission denied/);
  });
  await as(c, ROHAN, async () => {
    await assert.rejects(c.query(`insert into public.astro_usage (user_id, asked) values ($1, 0)`, [ROHAN]), /permission denied/);
  });
  await as(c, 'service', async () => {
    const take = async () => (await c.query(`select public.astro_take($1, 2) as ok`, [ROHAN])).rows[0].ok;
    assert.deepEqual([await take(), await take(), await take()], [true, true, false]);
  });
});

test('saved readings are only readable by their owner', async () => {
  await as(c, 'service', async () => {
    await c.query(`insert into public.astro_readings (user_id, key, lang, body) values ($1, 'k', 'en', 'secret reading')`, [ADITI]);
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [ROHAN]);
    await c.query('set local role authenticated');
    assert.equal((await c.query('select * from public.astro_readings')).rows.length, 0);
  });
});
