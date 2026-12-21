// Proves the database rules hold on their own, whatever the app code does.
// Each check runs as a real role (anon / authenticated / service_role) inside a
// rolled-back transaction, on a fresh embedded Postgres with the seed loaded.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ADMIN = '00000000-0000-4000-8000-0000000000a1';
const ROHAN = '00000000-0000-4000-8000-000000001001'; // member, matched with Aditi
const ARJUN = '00000000-0000-4000-8000-000000001002'; // not a member
const KARAN = '00000000-0000-4000-8000-000000001003'; // not a member
const ANIKET = '00000000-0000-4000-8000-000000001006'; // pending review
const ADITI = '00000000-0000-4000-8000-000000002001'; // member, matched with Rohan
const SNEHA = '00000000-0000-4000-8000-000000002002'; // has a pending interest from Arjun
const MEERA = '00000000-0000-4000-8000-000000002006'; // draft

let db;
let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

const rows = async (sql, params = []) => (await c.query(sql, params)).rows;
const fails = async (fn, re) => {
  await assert.rejects(fn, re);
};

test('signed-out visitors see only public cards of approved profiles', async () => {
  await as(c, 'anon', async () => {
    const cards = await rows('select * from profile_cards');
    assert.equal(cards.length, 10, '10 approved profiles in the seed');
    assert.ok(!cards.some((r) => r.id === ANIKET || r.id === MEERA), 'no pending or draft profiles');
    const keys = Object.keys(cards[0]);
    for (const hidden of ['full_name', 'date_of_birth', 'about', 'phone', 'photo_path', 'community'])
      assert.ok(!keys.includes(hidden), `card must not expose ${hidden}`);
  });
  await as(c, 'anon', async () => {
    await assert.rejects(c.query('select * from profile_contacts'), /permission denied/, 'contacts hidden');
  });
  await as(c, 'anon', async () => {
    await assert.rejects(c.query('select id from profiles'), /permission denied/, 'full profiles hidden');
  });
});

test('a signed-in non-member sees only their own full profile', async () => {
  await as(c, ARJUN, async () => {
    const p = await rows('select id from profiles');
    assert.deepEqual(p.map((r) => r.id), [ARJUN]);
  });
});

test('a member sees full approved profiles, but no drafts or pending ones', async () => {
  await as(c, ROHAN, async () => {
    const ids = (await rows('select id from profiles')).map((r) => r.id);
    assert.ok(ids.includes(SNEHA));
    assert.ok(!ids.includes(ANIKET) && !ids.includes(MEERA));
  });
});

test('phone numbers: only the owner, an admin, or a matched member', async () => {
  await as(c, ROHAN, async () => {
    const phones = (await rows('select id from profile_contacts')).map((r) => r.id).sort();
    assert.deepEqual(phones, [ROHAN, ADITI].sort(), 'Rohan sees his own and his match Aditi');
  });
  await as(c, ARJUN, async () => {
    const phones = (await rows('select id from profile_contacts')).map((r) => r.id);
    assert.deepEqual(phones, [ARJUN], 'non-member sees only his own');
  });
  await as(c, ADMIN, async () => {
    assert.equal((await rows('select id from profile_contacts')).length, 5);
  });
});

test('users cannot make themselves members, approve themselves, or change consent', async () => {
  await as(c, ARJUN, async () => {
    await c.query(`update profiles set is_member = true, member_since = now(), status = 'approved',
                   consent_at = '2000-01-01' where id = $1`, [ARJUN]);
    // Membership flags and dates are read through profile_meta() (round 326), as the site does.
    const [p] = await rows(`select (m ->> 'is_member')::boolean as is_member, m ->> 'member_since' as member_since, status, m ->> 'consent_at' as consent_at
                              from (select status, public.profile_meta(id) as m from profiles where id = $1) x`, [ARJUN]);
    assert.equal(p.is_member, false);
    assert.equal(p.member_since, null);
    assert.equal(p.status, 'approved', 'stays approved (no self-promotion beyond it)');
    assert.notEqual(new Date(p.consent_at).getUTCFullYear(), 2000);
  });
  await as(c, MEERA, async () => {
    await c.query(`update profiles set status = 'approved' where id = $1`, [MEERA]);
    const [p] = await rows('select status from profiles where id = $1', [MEERA]);
    assert.equal(p.status, 'draft', 'a draft cannot jump to approved');
    await c.query(`update profiles set status = 'pending_review' where id = $1`, [MEERA]);
    const [q] = await rows('select status from profiles where id = $1', [MEERA]);
    assert.equal(q.status, 'pending_review', 'a draft can be submitted for review');
  });
});

test('editing an approved profile sends it back for review', async () => {
  await as(c, KARAN, async () => {
    await c.query(`update profiles set about = 'Changed my bio' where id = $1`, [KARAN]);
    const [p] = await rows('select status from profiles where id = $1', [KARAN]);
    assert.equal(p.status, 'pending_review');
  });
});

test('users cannot edit someone else', async () => {
  await as(c, ARJUN, async () => {
    const r = await c.query(`update profiles set about = 'hacked' where id = $1`, [SNEHA]);
    assert.equal(r.rowCount, 0);
  });
});

test('legal age is enforced: men 21+, women 18+', async (t) => {
  const young = new Date();
  young.setFullYear(young.getFullYear() - 20);
  const dob = young.toISOString().slice(0, 10); // 20 years old
  await c.query(`insert into auth.users (id) values ('00000000-0000-4000-8000-000000009001'),
                                                   ('00000000-0000-4000-8000-000000009002')`);
  t.after(() => c.query(`delete from auth.users where id in ('00000000-0000-4000-8000-000000009001',
                                                            '00000000-0000-4000-8000-000000009002')`));
  await as(c, 'service', async () => {
    await fails(() => c.query(
      `insert into profiles (id, full_name, gender, seeking, date_of_birth, consent_at)
       values ('00000000-0000-4000-8000-000000009001', 'Too Young', 'male', 'female', $1, now())`, [dob]),
      /profiles_legal_age/);
  });
  await as(c, 'service', async () => {
    await c.query(
      `insert into profiles (id, full_name, gender, seeking, date_of_birth, consent_at)
       values ('00000000-0000-4000-8000-000000009002', 'Old Enough', 'female', 'male', $1, now())`, [dob]);
  });
});

test('a new profile always starts as a draft non-member', async () => {
  await c.query(`insert into auth.users (id) values ('00000000-0000-4000-8000-000000009003')`);
  try {
    await as(c, '00000000-0000-4000-8000-000000009003', async () => {
      await c.query(
        `insert into profiles (id, full_name, gender, seeking, date_of_birth, status, is_member, consent_at)
         values ('00000000-0000-4000-8000-000000009003', 'New Person', 'female', 'male', '1995-01-01',
                 'approved', true, now())`);
      const [p] = await rows(`select status, (public.profile_meta(id) ->> 'is_member')::boolean as is_member from profiles where id = auth.uid()`);
      assert.equal(p.status, 'draft');
      assert.equal(p.is_member, false);
    });
  } finally {
    await c.query(`delete from auth.users where id = '00000000-0000-4000-8000-000000009003'`);
  }
});

test('only members can send interest, only to approved profiles of the gender they seek', async () => {
  await as(c, KARAN, async () => {
    await fails(() => c.query('insert into interests (from_id, to_id) values ($1, $2)', [KARAN, SNEHA]), /row-level security/);
  });
  await as(c, ROHAN, async () => {
    await c.query('insert into interests (from_id, to_id) values ($1, $2)', [ROHAN, SNEHA]);
  });
  await as(c, ROHAN, async () => {
    await fails(() => c.query('insert into interests (from_id, to_id) values ($1, $2)', [ROHAN, MEERA]), /row-level security/);
  });
  await as(c, ROHAN, async () => {
    await fails(() => c.query('insert into interests (from_id, to_id) values ($1, $2)', [ROHAN, KARAN]), /row-level security/);
  });
  await as(c, ROHAN, async () => {
    await fails(() => c.query(`insert into interests (from_id, to_id, status) values ($1, $2, 'accepted')`, [ROHAN, SNEHA]), /row-level security|permission denied/);
  });
});

test('only the receiver can accept an interest', async () => {
  await as(c, ARJUN, async () => {
    const r = await c.query(`update interests set status = 'accepted' where from_id = $1 and to_id = $2`, [ARJUN, SNEHA]);
    assert.equal(r.rowCount, 0, 'the sender cannot accept their own interest');
  });
  await as(c, SNEHA, async () => {
    const r = await c.query(`update interests set status = 'accepted', responded_at = now() where from_id = $1 and to_id = $2`, [ARJUN, SNEHA]);
    assert.equal(r.rowCount, 1);
  });
});

test('payments: users cannot write them or call complete_payment', async () => {
  await as(c, ARJUN, async () => {
    await fails(() => c.query(`insert into payments (user_id, provider, provider_order_id, amount_paise, status)
                               values ($1, 'x', 'o1', 49900, 'paid')`, [ARJUN]), /permission denied/);
  });
  await as(c, ARJUN, async () => {
    await fails(() => c.query(`select complete_payment('o1')`), /permission denied/);
  });
});

test('the server completing a payment makes the user a member, once, and logs it', async () => {
  await as(c, 'service', async () => {
    await c.query(`insert into payments (user_id, provider, provider_order_id, amount_paise)
                   values ($1, 'mock', 'order_test_1', 49900)`, [ARJUN]);
    const [first] = await rows(`select complete_payment('order_test_1') as u`);
    assert.equal(first.u, ARJUN);
    const [again] = await rows(`select complete_payment('order_test_1') as u`);
    assert.equal(again.u, null, 'a repeated webhook does nothing');
    const [p] = await rows('select is_member from profiles where id = $1', [ARJUN]);
    assert.equal(p.is_member, true);
    const logs = await rows(`select action from audit_log where target_id = $1`, [ARJUN]);
    assert.deepEqual(logs.map((l) => l.action), ['payment.completed']);
  });
});

test('admin status changes: admins only, always logged; the log is append-only', async () => {
  await as(c, ARJUN, async () => {
    await fails(() => c.query(`select admin_set_profile_status($1, 'approved')`, [ANIKET]), /admin only/);
  });
  await as(c, ADMIN, async () => {
    await c.query(`select admin_set_profile_status($1, 'approved', 'looks fine')`, [ANIKET]);
    const [p] = await rows('select status from profiles where id = $1', [ANIKET]);
    assert.equal(p.status, 'approved');
    const [log] = await rows(`select action, actor_id from audit_log where target_id = $1`, [ANIKET]);
    assert.equal(log.action, 'profile.status');
    assert.equal(log.actor_id, ADMIN);
  });
  await as(c, ADMIN, async () => {
    await fails(() => c.query('delete from audit_log'), /permission denied/);
  });
});

test('photos: members cannot write to photo storage at all (only the server, after its checks)', async () => {
  await as(c, ARJUN, async () => {
    await fails(() => c.query(`insert into storage.objects (bucket_id, name) values ('photos', $1)`, [`${ARJUN}/main-1.webp`]), /row-level security/);
  });
  await as(c, ARJUN, async () => {
    await fails(() => c.query(`insert into storage.objects (bucket_id, name) values ('photos', $1)`, [`${SNEHA}/main-1.webp`]), /row-level security/);
  });
});

test('photos: a profile can only point at a server-named file in its own folder', async () => {
  await as(c, ARJUN, async () => {
    await fails(() => c.query(`update public.profiles set photo_path = $1 where id = $2`, [`${SNEHA}/main-1.webp`, ARJUN]), /check constraint/);
  });
  await as(c, ARJUN, async () => {
    await fails(() => c.query(`update public.profiles set photo_path = $1 where id = $2`, [`${ARJUN}/evil.svg`, ARJUN]), /check constraint/);
  });
  await as(c, ARJUN, async () => {
    await c.query(`update public.profiles set photo_path = $1 where id = $2`, [`${ARJUN}/main-123.webp`, ARJUN]);
  });
});

test('every public table has row level security on', async () => {
  const off = await rows(`select tablename from pg_tables where schemaname = 'public' and not rowsecurity`);
  assert.deepEqual(off, []);
});
