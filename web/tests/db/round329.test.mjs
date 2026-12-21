// Table rights are trimmed to what the app uses (defence in depth on top of row security).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

test('no visitor or member may truncate, add triggers or foreign keys on any table', async () => {
  const { rows } = await c.query(`select table_name, grantee, privilege_type from information_schema.role_table_grants
    where table_schema = 'public' and grantee in ('anon', 'authenticated') and privilege_type in ('TRUNCATE', 'TRIGGER', 'REFERENCES')`);
  assert.deepEqual(rows, []);
});

test('visitors have no rights at all on private tables', async () => {
  const { rows } = await c.query(`select distinct table_name from information_schema.role_table_grants
    where table_schema = 'public' and grantee = 'anon' order by 1`);
  assert.deepEqual(rows.map((r) => r.table_name), ['profile_cards']);
});

test('members cannot write the admin list, the audit log or payments', async () => {
  for (const sql of [
    `insert into public.admin_users (user_id) values ('${ROHAN}')`,
    `insert into public.audit_log (actor_id, action) values ('${ROHAN}', 'x')`,
    `delete from public.audit_log`,
    `insert into public.payments (user_id, provider, provider_order_id, amount_paise, product) values ('${ROHAN}', 'upi', 'x1', 100, 'silver')`,
    `update public.payments set status = 'paid'`,
    `truncate public.shortlist`,
  ]) {
    await as(c, ROHAN, async () => { await assert.rejects(c.query(sql), /permission denied/, sql); });
  }
});
