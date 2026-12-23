// Suggestions look at both sides (Round 405): the server may read what others are looking for, members still may not.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
const ADITI = '00000000-0000-4000-8000-000000002001';
let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

test('the server reads the preferences of the people it is about to order', async () => {
  await c.query('begin');
  await c.query('set local role service_role');
  const { rows } = await c.query('select id from public.partner_prefs where id = any($1::uuid[])', [[ROHAN, ADITI]]);
  await c.query('rollback');
  assert.equal(rows.length, 2);
});

test('a member still sees only their own preferences, and a visitor none', async () => {
  await as(c, ROHAN, async () => {
    const { rows } = await c.query('select id from public.partner_prefs');
    assert.deepEqual(rows.map((r) => r.id), [ROHAN]);
  });
  await as(c, 'anon', async () => { await assert.rejects(c.query('select id from public.partner_prefs'), /permission denied/); });
});
