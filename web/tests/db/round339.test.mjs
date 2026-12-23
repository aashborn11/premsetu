// Sweep: for every table a signed-in member can read, they see only their own rows (or the few
// rows the rules share on purpose). Checked for a non-member and for a member.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001'; // member, matched with Aditi
const ARJUN = '00000000-0000-4000-8000-000000001002'; // not a member
const ADITI = '00000000-0000-4000-8000-000000002001';
const SNEHA = '00000000-0000-4000-8000-000000002002';
let db; let c;
before(async () => {
  db = await startDb({ seed: true }); c = db.client;
  // Make sure every table holds rows that belong to someone else (Sneha), so the checks below mean something.
  await c.query(`insert into public.shortlist (user_id, profile_id) values ($1, $2) on conflict do nothing`, [SNEHA, ROHAN]);
  await c.query(`insert into public.blocks (blocker_id, blocked_id) values ($1, $2) on conflict do nothing`, [SNEHA, ARJUN]);
  await c.query(`insert into public.reports (reporter_id, reported_id, reason) values ($1, $2, 'test')`, [SNEHA, ARJUN]);
  await c.query(`insert into public.callback_requests (user_id) values ($1)`, [SNEHA]);
  await c.query(`insert into public.family_links (user_id, token) values ($1, 'snehas-private-family-link')`, [SNEHA]);
  await c.query(`insert into public.family_votes (user_id, person_id, voter_key, voter, answer) values ($1, $2, gen_random_uuid(), 'Appa', 'yes')`, [SNEHA, ROHAN]);
  await c.query(`insert into public.team_checks (user_id, kind) values ($1, 'id')`, [SNEHA]);
  await c.query(`insert into public.review_replies (user_id, reasons) values ($1, '{about}')`, [SNEHA]);
  await c.query(`insert into public.partner_prefs (id, age_min, age_max) values ($1, 25, 35) on conflict (id) do nothing`, [SNEHA]);
  await c.query(`insert into public.email_prefs (id, on_interest) values ($1, false) on conflict (id) do nothing`, [SNEHA]);
});
after(async () => { await db?.stop(); });

// Rows a person must never see: [table, SQL condition meaning "not mine and not shared with me"].
const PRIVATE = [
  ['admin_users', `user_id <> auth.uid()`],
  ['astro_readings', `user_id <> auth.uid()`],
  ['astro_usage', `user_id <> auth.uid()`],
  ['audit_log', `true`],
  ['birth_details', `user_id <> auth.uid()`],
  ['blocks', `blocker_id <> auth.uid()`],
  ['callback_requests', `user_id <> auth.uid()`],
  ['email_prefs', `id <> auth.uid()`],
  ['family_links', `user_id <> auth.uid()`],
  ['family_votes', `user_id <> auth.uid()`],
  ['interests', `from_id <> auth.uid() and to_id <> auth.uid()`],
  ['memberships', `user_id <> auth.uid()`],
  ['partner_prefs', `id <> auth.uid()`],
  ['payments', `user_id <> auth.uid()`],
  ['profile_contacts', `id <> auth.uid() and not public.is_matched(auth.uid(), id)`],
  ['reports', `reporter_id <> auth.uid()`],
  ['review_replies', `user_id <> auth.uid()`],
  ['shortlist', `user_id <> auth.uid()`],
  ['team_checks', `user_id <> auth.uid()`],
];

test('every member-readable table is in this sweep', async () => {
  const { rows } = await c.query(`select distinct table_name from information_schema.role_table_grants
    where table_schema = 'public' and grantee = 'authenticated' and privilege_type = 'SELECT' order by 1`);
  const known = new Set([...PRIVATE.map(([t]) => t), 'profile_cards', 'profile_photos']);
  const missing = rows.map((r) => r.table_name).filter((t) => !known.has(t));
  assert.deepEqual(missing, [], 'a new readable table needs a line in this sweep');
});

for (const who of [ARJUN, ROHAN]) {
  for (const [table, cond] of PRIVATE) {
    test(`${who === ROHAN ? 'a member' : 'a non-member'} sees no one else's ${table}`, async () => {
      await as(c, who, async () => {
        const { rows } = await c.query(`select count(*)::int n from public.${table} where ${cond}`);
        assert.equal(rows[0].n, 0);
      });
    });
  }
}

test("a non-member cannot see anyone else's extra photos; a member sees only live, allowed ones", async () => {
  await as(c, ARJUN, async () => {
    const { rows } = await c.query(`select count(*)::int n from public.profile_photos where profile_id <> auth.uid()`);
    assert.equal(rows[0].n, 0);
  });
  await as(c, ROHAN, async () => {
    const { rows } = await c.query(`select count(*)::int n from public.profile_photos ph join public.profiles p on p.id = ph.profile_id
      where ph.profile_id <> auth.uid() and (p.status <> 'approved' or not public.photo_visible(p.id))`);
    assert.equal(rows[0].n, 0);
  });
});

test('the sweep is not empty: other people do have rows in these tables', async () => {
  for (const t of ['shortlist', 'review_replies', 'blocks', 'reports', 'callback_requests', 'partner_prefs', 'email_prefs', 'interests', 'family_links', 'family_votes']) {
    const { rows } = await c.query(`select count(*)::int n from public.${t}`);
    assert.ok(rows[0].n > 0, `${t} has no rows to hide`);
  }
});
