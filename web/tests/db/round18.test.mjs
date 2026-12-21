// Round 18: pay by UPI directly. A claim (UTR) is written by the server only;
// membership comes only from an admin confirming it, and that is logged.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ADMIN = '00000000-0000-4000-8000-0000000000a1';
const KARAN = '00000000-0000-4000-8000-000000001003'; // not a member
const PRIYA = '00000000-0000-4000-8000-000000002003'; // not a member
const order = (n) => `ps_${String(n).padStart(32, '0')}`;

let db, c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });
const one = async (sql, p = []) => (await c.query(sql, p)).rows[0];
// Like as(), but keeps what the function did.
const asKept = async (uid, fn) => {
  await c.query('begin');
  await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid]);
  await c.query('set local role authenticated');
  try { const r = await fn(); await c.query('commit'); return r; } catch (e) { await c.query('rollback'); throw e; }
};

// What the server does (service role) when a member sends a UTR.
const claim = (uid, n, utr) => c.query(
  `insert into payments (user_id, provider, provider_order_id, amount_paise, utr, claimed_at)
   values ($1, 'upi', $2, 49900, $3, now())`, [uid, order(n), utr]);

test('members cannot write a claim or confirm one themselves', async () => {
  await as(c, KARAN, () => assert.rejects(claim(KARAN, 1, '111111111111'), /row-level security|permission denied/));
  await claim(KARAN, 2, '222222222222');
  await as(c, KARAN, async () => {
    // No write rights on payments for members at all; only the server writes them.
    await assert.rejects(c.query(`update payments set status = 'paid' where provider_order_id = $1`, [order(2)]), /permission denied/);
  });
  await as(c, KARAN, async () => {
    await assert.rejects(c.query(`select public.complete_payment($1)`, [order(2)]), /permission denied/);
  });
  await as(c, KARAN, () => assert.rejects(c.query(`select public.admin_review_upi($1, true)`, [order(2)]), /admin only/));
  await as(c, 'anon', () => assert.rejects(c.query(`select public.admin_review_upi($1, true)`, [order(2)]), /permission denied/));
  const p = await one(`select status::text, (select is_member from profiles where id = $2) m from payments where provider_order_id = $1`, [order(2), KARAN]);
  assert.deepEqual(p, { status: 'created', m: false });
  // the owner can read their own claim (to see it is waiting)
  await as(c, KARAN, async () => {
    const r = (await c.query(`select utr from payments where provider_order_id = $1`, [order(2)])).rows;
    assert.deepEqual(r, [{ utr: '222222222222' }]);
  });
  await as(c, PRIYA, async () => {
    const r = (await c.query(`select utr from payments where provider_order_id = $1`, [order(2)])).rows;
    assert.equal(r.length, 0, 'someone else can read the claim');
  });
});

test('a UTR is 12 digits, backs one payment, and one claim waits per person', async () => {
  await assert.rejects(claim(PRIYA, 3, '12345'), /check constraint/);
  await assert.rejects(claim(PRIYA, 4, '222222222222'), /payments_utr_once/, 'the same UTR was accepted twice');
  await assert.rejects(c.query(
    `insert into payments (user_id, provider, provider_order_id, amount_paise) values ($1, 'upi', $2, 49900)`, [PRIYA, order(5)]),
  /payments_upi_has_utr/, 'a UPI claim without a UTR');
  await claim(PRIYA, 6, '666666666666');
  await assert.rejects(claim(PRIYA, 7, '777777777777'), /payments_one_open_upi/, 'two open claims for one person');
});

test('admin refuses: member sees the reason, the UTR can be sent again, logged', async () => {
  await asKept(ADMIN, async () => {
    const r = await one(`select public.admin_review_upi($1, false, 'Not in statement') as u`, [order(6)]);
    assert.equal(r.u, PRIYA);
  });
  const p = await one(`select status::text, review_note from payments where provider_order_id = $1`, [order(6)]);
  assert.deepEqual(p, { status: 'failed', review_note: 'Not in statement' });
  assert.equal((await one(`select is_member from profiles where id = $1`, [PRIYA])).is_member, false);
  await claim(PRIYA, 8, '666666666666'); // same UTR again after a refusal: allowed
  const log = await one(`select actor_id::text, action from audit_log where detail->>'order' = $1`, [order(6)]);
  assert.deepEqual(log, { actor_id: ADMIN, action: 'payment.upi_refused' });
});

test('admin confirms: membership on, logged with the admin, and only once', async () => {
  await asKept(ADMIN, async () => {
    assert.equal((await one(`select public.admin_review_upi($1, true) as u`, [order(2)])).u, KARAN);
  });
  await as(c, ADMIN, async () => {
    assert.equal((await one(`select public.admin_review_upi($1, true) as u`, [order(2)])).u, null, 'confirmed twice');
    assert.equal((await one(`select public.admin_review_upi($1, false) as u`, [order(2)])).u, null, 'refused after paid');
  });
  const p = await one(`select y.status::text, y.paid_at is not null as paid, pr.is_member
                         from payments y join profiles pr on pr.id = y.user_id where provider_order_id = $1`, [order(2)]);
  assert.deepEqual(p, { status: 'paid', paid: true, is_member: true });
  const log = (await c.query(`select actor_id::text, action from audit_log where detail->>'order' = $1 order by id`, [order(2)])).rows;
  assert.deepEqual(log, [{ actor_id: null, action: 'payment.completed' }, { actor_id: ADMIN, action: 'payment.upi_confirmed' }]);
});

test('a gateway order cannot be confirmed through the UPI review', async () => {
  await c.query(`insert into payments (user_id, provider, provider_order_id, amount_paise) values ($1, 'cashfree', $2, 49900)`, [PRIYA, order(9)]);
  await as(c, ADMIN, async () => {
    assert.equal((await one(`select public.admin_review_upi($1, true) as u`, [order(9)])).u, null);
  });
  assert.equal((await one(`select status::text s from payments where provider_order_id = $1`, [order(9)])).s, 'created');
});
