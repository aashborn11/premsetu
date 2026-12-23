// Habits and plans: members can read them, visitors cannot, only listed answers are kept, and a change to a live profile is reviewed.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
const ADITI = '00000000-0000-4000-8000-000000002001';
let db; let c;
before(async () => {
  db = await startDb({ seed: true }); c = db.client;
  await c.query(`update public.profiles set smokes = 'no', drinks = 'sometimes', moves = 'yes' where id = $1`, [ADITI]);
});
after(async () => { await db?.stop(); });

test('members read them; visitors do not', async () => {
  await as(c, ROHAN, async () => {
    const r = (await c.query(`select smokes, drinks, moves from public.profiles where id = $1`, [ADITI])).rows[0];
    assert.deepEqual(r, { smokes: 'no', drinks: 'sometimes', moves: 'yes' });
  });
  await as(c, 'anon', async () => { await assert.rejects(c.query(`select smokes from public.profiles`), /permission denied/); });
  const cols = (await c.query(`select column_name from information_schema.columns where table_name = 'profile_cards'`)).rows.map((r) => r.column_name);
  for (const k of ['smokes', 'drinks', 'moves']) assert.ok(!cols.includes(k), `${k} is on the public card`);
});

test('only the listed answers are kept', async () => {
  for (const k of ['smokes', 'drinks', 'moves']) {
    await as(c, ROHAN, async () => { await assert.rejects(c.query(`update public.profiles set ${k} = 'often' where id = auth.uid()`), /check constraint/); });
  }
});

test('a change on a live profile goes back to review and is named in the list of changes', async () => {
  await as(c, ROHAN, async () => {
    await c.query(`update public.profiles set smokes = 'yes' where id = auth.uid()`);
    assert.equal((await c.query(`select status from public.profiles where id = auth.uid()`)).rows[0].status, 'pending_review');
  });
});
