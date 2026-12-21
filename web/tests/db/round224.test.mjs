// Registration fee and plans: only a verified payment grants them, and they run out.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ARJUN = '00000000-0000-4000-8000-000000001002'; // not a member
const ROHAN = '00000000-0000-4000-8000-000000001001'; // member
const MEERA = '00000000-0000-4000-8000-000000002006'; // draft
let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });
const one = async (sql, p = []) => (await c.query(sql, p)).rows[0];

test('members cannot write their own membership or read anyone else\'s', async () => {
  await as(c, ARJUN, async () => {
    await assert.rejects(c.query(`update public.memberships set plan = 'gold', plan_until = now() + interval '1 year' where user_id = $1`, [ARJUN]), /permission denied/);
  });
  await as(c, ARJUN, async () => {
    await assert.rejects(c.query(`insert into public.memberships (user_id, registered_at) values ($1, now())`, [MEERA]), /permission denied/);
  });
  await as(c, ARJUN, async () => {
    const rows = (await c.query('select user_id from public.memberships')).rows.map((r) => r.user_id);
    assert.deepEqual(rows, [ARJUN]);
  });
});

test('a draft cannot go for review until the registration fee is paid', async () => {
  await c.query('begin');
  try {
    await c.query('delete from public.memberships where user_id = $1', [MEERA]);
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [MEERA]);
    await c.query('set local role authenticated');
    await c.query(`update public.profiles set status = 'pending_review' where id = $1`, [MEERA]);
    assert.equal((await one('select status from public.profiles where id = $1', [MEERA])).status, 'draft');
    await c.query('reset role');
    await c.query(`insert into public.payments (user_id, provider, provider_order_id, amount_paise, product) values ($1, 'mock', 'ps_reg1', 9900, 'registration')`, [MEERA]);
    await c.query(`select public.complete_payment('ps_reg1')`);
    assert.equal((await one('select public.is_member($1) as m', [MEERA])).m, false, 'registration alone is not membership');
    await c.query('set local role authenticated');
    await c.query(`update public.profiles set status = 'pending_review' where id = $1`, [MEERA]);
    assert.equal((await one('select status from public.profiles where id = $1', [MEERA])).status, 'pending_review');
  } finally { await c.query('rollback'); }
});

test('a plan makes you a member until it runs out, and buying again adds time', async () => {
  await c.query('begin');
  try {
    await c.query(`insert into public.payments (user_id, provider, provider_order_id, amount_paise, product) values ($1, 'mock', 'ps_s1', 49900, 'silver')`, [ARJUN]);
    await c.query(`select public.complete_payment('ps_s1')`);
    let m = await one('select plan, plan_until > now() + interval \'85 days\' as long, public.is_member($1) as mem from public.memberships where user_id = $1', [ARJUN]);
    assert.deepEqual([m.plan, m.long, m.mem], ['silver', true, true]);
    assert.equal(await (await one(`select public.complete_payment('ps_s1') as u`)).u, null, 'a repeated webhook grants nothing more');
    await c.query(`insert into public.payments (user_id, provider, provider_order_id, amount_paise, product) values ($1, 'mock', 'ps_g1', 99900, 'gold')`, [ARJUN]);
    await c.query(`select public.complete_payment('ps_g1')`);
    m = await one(`select plan, plan_until > now() + interval '8 months' as long, public.interest_limit($1) as lim from public.memberships where user_id = $1`, [ARJUN]);
    assert.deepEqual([m.plan, m.long, m.lim], ['gold', true, 40]);
    await c.query(`insert into public.payments (user_id, provider, provider_order_id, amount_paise, product) values ($1, 'mock', 'ps_s2', 49900, 'silver')`, [ARJUN]);
    await c.query(`select public.complete_payment('ps_s2')`);
    m = await one(`select plan, public.interest_limit($1) as lim from public.memberships where user_id = $1`, [ARJUN]);
    assert.deepEqual([m.plan, m.lim], ['gold', 40], 'a smaller plan paid later never takes Gold away');
    await c.query(`update public.memberships set plan_until = now() - interval '1 day' where user_id = $1`, [ARJUN]);
    assert.equal((await one('select public.is_member($1) as m', [ARJUN])).m, false, 'expired plan: no longer a member');
    assert.equal((await one('select public.is_member($1) as m', [ROHAN])).m, true, 'members from before plans keep membership');
  } finally { await c.query('rollback'); }
});
