// Round 2 rules: blocking, shortlist, interest limit, report handling.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ADMIN = '00000000-0000-4000-8000-0000000000a1';
const ROHAN = '00000000-0000-4000-8000-000000001001'; // member, matched with Aditi
const ARJUN = '00000000-0000-4000-8000-000000001002'; // not a member, seeks women
const KARAN = '00000000-0000-4000-8000-000000001003';
const ADITI = '00000000-0000-4000-8000-000000002001'; // member, matched with Rohan
const SNEHA = '00000000-0000-4000-8000-000000002002';
const MEERA = '00000000-0000-4000-8000-000000002006'; // draft

let db, c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });
const rows = async (sql, p = []) => (await c.query(sql, p)).rows;

test('a block hides both people from each other everywhere and ends their match', async () => {
  await as(c, ADITI, async () => {
    await c.query('insert into blocks (blocker_id, blocked_id) values ($1, $2)', [ADITI, ROHAN]);
    assert.equal((await rows('select * from blocks')).length, 1, 'the blocker sees her block');
    assert.equal((await rows('select id from profiles where id = $1', [ROHAN])).length, 0, 'she no longer sees him');
    assert.equal((await rows('select id from interests')).length, 0, 'the match is gone');
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [ROHAN]);
    assert.equal((await rows('select * from blocks')).length, 0, 'he cannot see who blocked him');
    assert.equal((await rows('select id from profiles where id = $1', [ADITI])).length, 0, 'he no longer sees her profile');
    assert.equal((await rows('select id from profile_cards where id = $1', [ADITI])).length, 0, 'nor her card');
    assert.equal((await rows('select id from profile_contacts where id = $1', [ADITI])).length, 0, 'nor her phone');
    await assert.rejects(
      c.query('insert into interests (from_id, to_id) values ($1, $2)', [ROHAN, ADITI]), /row-level security/);
  });
});

test('nobody can block on someone else\'s behalf', async () => {
  await as(c, ROHAN, async () => {
    await assert.rejects(
      c.query('insert into blocks (blocker_id, blocked_id) values ($1, $2)', [SNEHA, KARAN]), /row-level security/);
  });
});

test('signed-out visitors still see every unblocked card', async () => {
  await as(c, 'anon', async () => {
    assert.equal((await rows('select id from profile_cards')).length, 10);
  });
});

test('shortlist: anyone signed in, only visible profiles of the gender they seek, private', async () => {
  await as(c, ARJUN, async () => {
    await c.query('insert into shortlist (user_id, profile_id) values ($1, $2)', [ARJUN, SNEHA]);
    assert.equal((await rows('select * from shortlist')).length, 1);
  });
  for (const [who, target] of [[ARJUN, MEERA], [ARJUN, KARAN], [ROHAN, SNEHA]]) {
    await as(c, ARJUN, async () => {
      await assert.rejects(
        c.query('insert into shortlist (user_id, profile_id) values ($1, $2)', [who, target]), /row-level security/,
        `${who} → ${target}`);
    });
  }
  await as(c, ARJUN, async () => {
    await c.query('set local role postgres');
    await c.query('insert into shortlist (user_id, profile_id) values ($1, $2)', [ROHAN, SNEHA]);
    await c.query('set local role authenticated');
    assert.equal((await rows('select * from shortlist')).length, 0, 'cannot read Rohan\'s shortlist');
  });
});

test('a member can send at most 20 interests a day', async () => {
  await as(c, ROHAN, async () => {
    await c.query('set local role postgres');
    const { rows: made } = await c.query(`
      with u as (insert into auth.users (id, email)
                 select gen_random_uuid(), 'w' || g || '@t.test' from generate_series(1, 25) g returning id)
      insert into public.profiles (id, full_name, gender, seeking, date_of_birth, marital_status, status, consent_at)
      select id, 'Woman Test', 'female', 'male', '1996-01-01', 'never_married', 'approved', now() from u
      returning id`);
    await c.query('set local role authenticated');
    const [{ n: start }] = await rows('select public.interests_sent_today() as n');
    let sent = 0;
    let refused = false;
    for (const { id } of made) {
      await c.query('savepoint s');
      try {
        await c.query('insert into interests (from_id, to_id) values ($1, $2)', [ROHAN, id]);
        await c.query('release savepoint s');
        sent++;
      } catch (e) {
        assert.match(e.message, /row-level security/);
        await c.query('rollback to savepoint s');
        refused = true;
        break;
      }
    }
    assert.ok(refused, 'the 21st was refused');
    assert.equal(start + sent, 20);
  });
});

test('reports: one open report per person per profile', async () => {
  await as(c, ARJUN, async () => {
    await c.query('insert into reports (reporter_id, reported_id, reason) values ($1, $2, $3)', [ARJUN, SNEHA, 'asked for money']);
    await assert.rejects(
      c.query('insert into reports (reporter_id, reported_id, reason) values ($1, $2, $3)', [ARJUN, SNEHA, 'again']), /duplicate/);
  });
});

test('only admins resolve reports; hiding is logged', async () => {
  await as(c, ARJUN, async () => {
    await c.query('insert into reports (reporter_id, reported_id, reason) values ($1, $2, $3)', [ARJUN, SNEHA, 'fake photo']);
    assert.equal((await rows('select * from reports')).length, 0, 'reporters cannot read reports');
    await assert.rejects(c.query('select admin_resolve_report(gen_random_uuid(), true)'), /admin only/);
  });
  await as(c, ADMIN, async () => {
    await c.query('set local role postgres');
    const [{ id }] = await rows('insert into reports (reporter_id, reported_id, reason) values ($1, $2, $3) returning id',
      [ARJUN, SNEHA, 'fake photo']);
    await c.query('set local role authenticated');
    await c.query('select admin_resolve_report($1, true, $2)', [id, 'checked']);
    const [r] = await rows('select resolved_at from reports where id = $1', [id]);
    assert.ok(r.resolved_at);
    const [p] = await rows('select status from profiles where id = $1', [SNEHA]);
    assert.equal(p.status, 'hidden');
    const log = await rows(`select action from audit_log where target_id = $1 order by at desc limit 1`, [SNEHA]);
    assert.equal(log[0].action, 'report.resolved_hidden');
  });
});

test('new tables have row level security on', async () => {
  const r = await rows(`select relname from pg_class where relname in ('blocks','shortlist') and relrowsecurity`);
  assert.equal(r.length, 2);
});
