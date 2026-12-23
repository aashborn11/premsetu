// The team's desk: only the team (with both sign-in steps) can use it; cash and refunds switch the right things on and off.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
const KARAN = '00000000-0000-4000-8000-000000001003';
const SNEHA = '00000000-0000-4000-8000-000000002002';
const TEAM = '00000000-0000-4000-8000-0000000000a1';
let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });
const one = async (sql, p = []) => Object.values((await c.query(sql, p)).rows[0] ?? {})[0];

const CALLS = [
  [`select public.admin_set_check($1, 'id', true)`, [ROHAN]], [`select public.admin_add_note($1, 'x')`, [ROHAN]], [`select public.admin_remove_note($1)`, [ROHAN]],
  [`select public.admin_record_payment($1, 'gold', 1, null)`, [ROHAN]], [`select public.admin_refund_payment('x', null)`, []],
  [`select * from public.admin_people('all', null, null, '', null, 10, 0)`, []], [`select public.admin_numbers()`, []], [`select public.admin_person($1)`, [ROHAN]],
  [`select * from public.admin_log(null, false, 10, 0)`, []],
];
const TABLES = ['team_notes', 'team_people'];

test('visitors and members are refused every team function, and cannot read the team tables', async () => {
  for (const [sql, p] of CALLS) {
    await as(c, 'anon', async () => { await assert.rejects(c.query(sql, p), /permission denied/, sql); });
    await as(c, ROHAN, async () => { await assert.rejects(c.query(sql, p), /admin only/, sql); });
  }
  for (const who of ['anon', ROHAN]) for (const t of TABLES) await as(c, who, async () => { await assert.rejects(c.query(`select * from public.${t}`), /permission denied/); });
  await as(c, ROHAN, async () => { await assert.rejects(c.query(`insert into public.team_checks (user_id, kind) values ($1, 'id')`, [ROHAN]), /permission denied/); });
});

test('a team password without the second step is not the team', async () => {
  const claims = (aal) => c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: TEAM, role: 'authenticated', aal })]);
  await as(c, TEAM, async () => {
    await claims('aal1');
    assert.equal(await one(`select public.is_admin()`), false);
    assert.equal(await one(`select count(*)::int from public.profile_contacts`), 0, 'no phone numbers');
    assert.equal(await one(`select count(*)::int from public.audit_log`), 0);
    assert.equal(await one(`select public.is_member($1)`, [ROHAN]), false, 'no answers about others');
  });
  await as(c, TEAM, async () => { await claims('aal1'); await assert.rejects(c.query(`select public.admin_numbers()`), /admin only/); });
  await as(c, TEAM, async () => { await claims('aal2'); assert.equal(await one(`select public.is_admin()`), true); });
  await as(c, TEAM, async () => { assert.equal(await one(`select public.is_admin()`), true, 'the site checks the step itself and sends no token'); });
});

test('checks: ticked once, taken back, logged; the member sees their own, nobody else does', async () => {
  await as(c, TEAM, async () => {
    for (const on of [true, true, false, true]) await c.query(`select public.admin_set_check($1, 'call', $2)`, [SNEHA, on]);
    assert.equal(await one(`select count(*)::int from public.audit_log where target_id = $1 and action like 'check.%'`, [SNEHA]), 3, 'a second press of the same is not news');
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [SNEHA]);
    assert.equal(await one(`select count(*)::int from public.team_checks`), 1);
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [ROHAN]);
    assert.equal(await one(`select count(*)::int from public.team_checks`), 0);
  });
  await as(c, TEAM, async () => { await assert.rejects(c.query(`select public.admin_set_check($1, 'aadhaar', true)`, [SNEHA]), /check constraint/); });
});

test('cash switches the plan on; a refund takes back only what that payment bought', async () => {
  await as(c, TEAM, async () => {
    const pay = (p) => one(`select public.admin_record_payment($1, $2, 49900, 'Receipt 7')`, [KARAN, p]);
    const left = () => one(`select extract(day from plan_until - now())::int from public.memberships where user_id = $1`, [KARAN]);
    assert.equal(await one(`select public.is_member($1)`, [KARAN]), false);
    const a = await pay('silver'); const b = await pay('silver');
    assert.ok(await one(`select public.is_member($1)`, [KARAN]) && await left() > 170, 'paid twice: six months');
    assert.equal(await one(`select public.admin_refund_payment($1, 'charged twice')`, [b]), KARAN);
    assert.ok(await one(`select public.is_member($1)`, [KARAN]) && await left() < 95, 'the payment they keep still counts');
    assert.equal(await one(`select public.admin_refund_payment($1, null)`, [b]), null, 'only once');
    await c.query(`select public.admin_refund_payment($1, null)`, [a]);
    assert.equal(await one(`select public.is_member($1)`, [KARAN]), false);
    assert.equal(await one(`select count(*)::int from public.audit_log where action in ('payment.by_hand', 'payment.refunded') and actor_id = $1`, [TEAM]), 4);
    assert.equal(await one(`select public.admin_refund_payment('ps_nothing', null)`), null);
  });
});

test('registration by hand: once, and never for a made-up product', async () => {
  await as(c, TEAM, async () => {
    await c.query('reset role');
    await c.query(`update public.memberships set registered_at = null where user_id = $1`, [KARAN]);
    await c.query('set local role authenticated');
    const reg = () => one(`select public.admin_record_payment($1, 'registration', 9900, null)`, [KARAN]);
    const o = await reg();
    assert.ok(o && await one(`select public.is_registered($1)`, [KARAN]));
    assert.equal(await reg(), null);
    await c.query(`select public.admin_refund_payment($1, null)`, [o]);
    assert.equal(await one(`select public.is_registered($1)`, [KARAN]), false);
    await assert.rejects(c.query(`select public.admin_record_payment($1, 'member', 1, null)`, [KARAN]), /unknown product/);
  });
});
