// The daily job's two newer emails: new people who fit (weekly, only if switched on) and a plan that ends within a week.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const TEAM = '00000000-0000-4000-8000-0000000000a1';
const ROHAN = '00000000-0000-4000-8000-000000001001'; // member, looks for women
const ARJUN = '00000000-0000-4000-8000-000000001002'; // no plan
const PRIYA = '00000000-0000-4000-8000-000000002003';
let db; let c;
before(async () => {
  db = await startDb({ seed: true }); c = db.client;
  for (const id of [ROHAN, ARJUN]) {
    await c.query(`insert into public.partner_prefs (id, age_min, age_max) values ($1, 18, 60) on conflict (id) do update set age_min = 18, age_max = 60, religions = '{}', states = '{}', marital = '{}', min_height = null, community = null, no_manglik = false, veg_only = false`, [id]);
    await c.query(`insert into public.email_prefs (id, on_people) values ($1, true) on conflict (id) do update set on_people = true`, [id]);
  }
  await c.query(`delete from public.interests where $1 in (from_id, to_id)`, [PRIYA]);
  await live(PRIYA, '1 day');
});
after(async () => { await db?.stop(); });
const live = (id, ago) => c.query(`insert into public.audit_log (actor_id, action, target_id, detail, at) values ($1, 'profile.status', $2, '{"status":"approved"}', now() - $3::interval)`, [TEAM, id, ago]);
const people = async () => Object.fromEntries((await c.query(`select user_id, fresh from public.people_due()`)).rows.map((r) => [r.user_id, r.fresh]));
const plans = async () => (await c.query(`select user_id, plan from public.plan_end_due()`)).rows;

test('only the server can ask or mark', async () => {
  for (const who of ['anon', ROHAN]) for (const sql of ['select * from public.people_due()', 'select * from public.plan_end_due()', `select public.mail_sent('${ROHAN}')`, 'select * from public.mail_log'])
    await as(c, who, async () => { await assert.rejects(c.query(sql), /permission denied/, sql); });
});

test('the weekly email is off until the member switches it on, and only for themselves', async () => {
  const { rows } = await c.query(`select column_default from information_schema.columns where table_name = 'email_prefs' and column_name = 'on_people'`);
  assert.equal(rows[0].column_default, 'false');
  await as(c, ARJUN, async () => {
    await c.query(`update public.email_prefs set on_people = false`);
    assert.equal((await c.query(`select on_people from public.email_prefs`)).rows[0].on_people, false);
  });
  assert.ok((await people())[ROHAN], 'another member\'s switch did not change');
});

test('counts people who first went live since last time and fit the preferences', async () => {
  assert.equal((await people())[ROHAN], 1);
  assert.equal((await people())[ARJUN], 1);
  await c.query(`update public.partner_prefs set states = '{Goa}' where id = $1`, [ARJUN]);
  assert.equal((await people())[ARJUN], undefined, 'Priya is not in Goa');
  // "No manglik", height and the rest count only while a plan is on, as on the page.
  await c.query(`update public.partner_prefs set states = '{}', min_height = 200 where id in ($1, $2)`, [ARJUN, ROHAN]);
  const hasPlan = (await c.query(`select 1 from public.memberships where user_id = $1 and plan_until > now()`, [ROHAN])).rows.length > 0;
  const p = await people();
  assert.equal(p[ARJUN], 1);
  assert.equal(p[ROHAN], hasPlan ? undefined : 1);
  await c.query(`update public.partner_prefs set min_height = null`);
});

test('an edit approved again is not a new person; nor is someone blocked or already written to', async () => {
  await live(PRIYA, '30 days');
  assert.equal((await people())[ROHAN], undefined, 'first went live a month ago');
  await c.query(`delete from public.audit_log where target_id = $1 and at < now() - interval '20 days'`, [PRIYA]);
  await c.query(`insert into public.blocks (blocker_id, blocked_id) values ($1, $2)`, [PRIYA, ROHAN]);
  assert.equal((await people())[ROHAN], undefined, 'blocked');
  await c.query(`delete from public.blocks where blocker_id = $1`, [PRIYA]);
  assert.equal((await people())[ROHAN], 1);
});

test('once a week at most', async () => {
  await c.query(`select public.mail_sent($1)`, [ROHAN]);
  assert.equal((await people())[ROHAN], undefined);
  await c.query(`update public.mail_log set people_at = now() - interval '7 days' where user_id = $1`, [ROHAN]);
  assert.equal((await people())[ROHAN], 1);
});

test('a plan that ends within a week is due once per period, and does not touch the weekly date', async () => {
  await c.query(`insert into public.memberships (user_id, registered_at, plan, plan_until) values ($1, now(), 'gold', now() + interval '6 days')
    on conflict (user_id) do update set plan = 'gold', plan_until = excluded.plan_until`, [ROHAN]);
  assert.deepEqual(await plans(), [{ user_id: ROHAN, plan: 'gold' }]);
  const before = (await c.query(`select people_at from public.mail_log where user_id = $1`, [ROHAN])).rows[0].people_at;
  // As the server does it: the date comes out as a JavaScript date and goes back in.
  const { rows: [due] } = await c.query(`select user_id, until from public.plan_end_due()`);
  await c.query(`select public.mail_sent($1, $2)`, [due.user_id, due.until]);
  assert.deepEqual(await plans(), []);
  assert.deepEqual((await c.query(`select people_at from public.mail_log where user_id = $1`, [ROHAN])).rows[0].people_at, before);
  await c.query(`update public.memberships set plan_until = now() + interval '5 days' where user_id = $1`, [ROHAN]);
  assert.equal((await plans()).length, 1, 'a new end date is a new period');
  await c.query(`update public.memberships set plan_until = now() + interval '40 days' where user_id = $1`, [ROHAN]);
  assert.equal((await plans()).length, 0);
});
