// Send, take back, send again: every send counts towards the daily limit, and repeat sends are spotted
// (so they are not emailed again). The send log is for the server only.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001'; // member
const SNEHA = '00000000-0000-4000-8000-000000002002';
let db; let c;
const asRohan = async (fn) => {
  await c.query(`select set_config('request.jwt.claim.sub', $1, false)`, [ROHAN]);
  await c.query(`set role authenticated`);
  try { return await fn(); } finally { await c.query(`reset role`); await c.query(`select set_config('request.jwt.claim.sub', '', false)`); }
};

before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

test('taking an interest back does not give the send back', async () => {
  let limit; let refused = false; let sends = 0; let resent = [];
  await asRohan(async () => {
    limit = (await c.query(`select public.interest_limit() as n`)).rows[0].n;
    const before = (await c.query(`select public.interests_sent_today() as n`)).rows[0].n;
    for (let i = 0; i < limit + 2; i++) {
      try {
        await c.query(`insert into public.interests (from_id, to_id) values (auth.uid(), $1)`, [SNEHA]);
        sends++;
        resent.push((await c.query(`select public.interest_resent($1) as a`, [SNEHA])).rows[0].a);
        await c.query(`delete from public.interests where from_id = auth.uid() and to_id = $1`, [SNEHA]);
      } catch (e) { refused = /row-level security|permission/.test(e.message); break; }
    }
    assert.equal(before + sends, limit, 'sends stop at the daily limit');
  });
  assert.ok(refused, 'the send after the limit is refused');
  assert.equal(resent[0], false, 'the first send is new');
  assert.ok(resent.slice(1).every(Boolean), 'later sends to the same person are repeats');
});

test('nobody but the server can read or write the send log', async () => {
  for (const who of ['anon', ROHAN, SNEHA]) {
    for (const sql of [`select * from public.interest_sends`, `delete from public.interest_sends`,
      `insert into public.interest_sends (from_id, to_id) values ('${ROHAN}', '${SNEHA}')`]) {
      await as(c, who, async () => { await assert.rejects(c.query(sql), /permission denied/, `${who}: ${sql}`); });
    }
  }
  await as(c, 'anon', async () => { await assert.rejects(c.query(`select public.interest_resent('${SNEHA}')`), /permission denied/); });
});
