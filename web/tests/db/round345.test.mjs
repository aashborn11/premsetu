// Deleting an account removes everything about the person (privacy policy, section 6).
// Payments keep the amount and date for tax law, with the person detached; the team's log keeps only an ID.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
const SNEHA = '00000000-0000-4000-8000-000000002002';
let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

const FKS = `select con.conrelid::regclass::text as tbl, a.attname as col, con.confdeltype as rule
  from pg_constraint con join pg_attribute a on a.attrelid = con.conrelid and a.attnum = any(con.conkey)
 where con.contype = 'f' and con.confrelid in ('public.profiles'::regclass, 'auth.users'::regclass)`;

test('every link to a person is removed with them; only payments are kept, detached', async () => {
  const { rows } = await c.query(FKS);
  const keep = rows.filter((r) => r.rule !== 'c').map((r) => `${r.tbl}.${r.col}:${r.rule}`);
  assert.deepEqual(keep, ['payments.user_id:n'], 'a new table that points at a person must delete with them');
});

test('deleting an account leaves no row that points at the person', async () => {
  // Give Rohan something in the newer tables too.
  await c.query(`insert into public.callback_requests (user_id) values ($1)`, [ROHAN]);
  await c.query(`select public.record_view($1, $2)`, [ROHAN, SNEHA]);
  await c.query(`select public.record_view($1, $2)`, [SNEHA, ROHAN]);
  await c.query(`select public.digest_sent($1)`, [ROHAN]);
  await c.query(`insert into public.payments (user_id, provider, provider_order_id, amount_paise, product) values ($1, 'mock', 'del_test_1', 9900, 'registration')`, [ROHAN]);
  await c.query(`delete from auth.users where id = $1`, [ROHAN]);
  const { rows } = await c.query(FKS);
  for (const { tbl, col } of rows) {
    const n = (await c.query(`select count(*)::int n from ${tbl} where ${col} = $1`, [ROHAN])).rows[0].n;
    assert.equal(n, 0, `${tbl}.${col} still points at the deleted account`);
  }
  const pay = (await c.query(`select user_id, amount_paise from public.payments where provider_order_id = 'del_test_1'`)).rows[0];
  assert.deepEqual(pay, { user_id: null, amount_paise: 9900 }, 'payment kept for tax, with the person detached');
});
