// Setu Sathi call-back requests: only the server adds them; members see only their own; only the team marks them done.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
const ARJUN = '00000000-0000-4000-8000-000000001002';
const TEAM = '00000000-0000-4000-8000-0000000000a1';
let db; let c; let reqId;
before(async () => {
  db = await startDb({ seed: true }); c = db.client;
  const { rows } = await c.query(`insert into public.callback_requests (user_id) values ($1) returning id`, [ROHAN]);
  reqId = rows[0].id;
});
after(async () => { await db?.stop(); });

test('members and visitors cannot add, change or delete call-back requests directly', async () => {
  for (const who of ['anon', ROHAN, ARJUN]) {
    for (const sql of [
      `insert into public.callback_requests (user_id) values ('${ROHAN}')`,
      `update public.callback_requests set done_at = now()`,
      `delete from public.callback_requests`,
    ]) {
      await as(c, who, async () => { await assert.rejects(c.query(sql), /permission denied/, `${who}: ${sql}`); });
    }
  }
});

test('a member sees only their own request, a visitor sees none, the team sees all', async () => {
  await as(c, ROHAN, async () => { assert.equal((await c.query(`select id from public.callback_requests`)).rows.length, 1); });
  await as(c, ARJUN, async () => { assert.equal((await c.query(`select id from public.callback_requests`)).rows.length, 0); });
  await as(c, 'anon', async () => { await assert.rejects(c.query(`select id from public.callback_requests`), /permission denied/); });
  await as(c, TEAM, async () => { assert.equal((await c.query(`select id from public.callback_requests`)).rows.length, 1); });
});

test('only the team can mark a request done, and it is logged', async () => {
  await as(c, ROHAN, async () => { await assert.rejects(c.query(`select public.admin_callback_done($1)`, [reqId]), /admin only/); });
  await as(c, TEAM, async () => {
    await c.query(`select public.admin_callback_done($1)`, [reqId]);
    const { rows } = await c.query(`select done_at is not null as done, done_by from public.callback_requests where id = $1`, [reqId]);
    assert.equal(rows[0].done, true);
    assert.equal(rows[0].done_by, TEAM);
    const log = await c.query(`select 1 from public.audit_log where action = 'callback.done' and target_id = $1`, [ROHAN]);
    assert.equal(log.rows.length, 1);
  });
});
