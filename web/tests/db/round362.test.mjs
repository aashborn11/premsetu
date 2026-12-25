// A snapshot of every right that visitors (anon) and signed-in people (authenticated) hold in the public schema.
// Row rules (RLS) still apply on top; this catches a new table, column or right that was granted by accident.
// If you add one on purpose, update the lists here in the same change.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb } from './localdb.mjs';

let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

const TABLES = {
  admin_users: 'SELECT', astro_readings: 'SELECT', astro_usage: 'SELECT', audit_log: 'SELECT',
  birth_details: 'DELETE,INSERT,SELECT,UPDATE', blocks: 'DELETE,SELECT', callback_requests: 'SELECT', email_prefs: 'SELECT', family_links: 'SELECT', family_votes: 'SELECT',
  interests: 'DELETE,SELECT', memberships: 'SELECT', partner_prefs: 'DELETE,INSERT,SELECT,UPDATE', payments: 'SELECT',
  profile_cards: 'SELECT', profile_contacts: 'DELETE,INSERT,SELECT,UPDATE', profile_photos: 'DELETE,SELECT', review_replies: 'SELECT',
  profiles: 'DELETE,INSERT,UPDATE', reports: 'DELETE,SELECT', shortlist: 'DELETE,SELECT',
};
const PGCRYPTO = /^(armor|crypt|dearmor|decrypt|decrypt_iv|digest|encrypt|encrypt_iv|fips_mode|gen_random_bytes|gen_random_uuid|gen_salt|hmac|pgp_.*)$/;
const ANON_OK = ['age_of', 'blocks_end_interests', 'dob_of', 'has_contact', 'interest_limit', 'interests_sent_today', 'is_admin', 'is_blocked',
  'is_checked', 'is_featured', 'is_matched', 'is_member', 'is_registered', 'may_ask_about', 'plan_rank', 'profile_meta', 'profile_photos_added',
  'profiles_guard', 'profiles_ref_lock', 'profiles_registration_gate', 'prompts_ok', 'set_updated_at'];
const PROFILE_COLUMNS = 'about,annual_income_lakh,brothers,city,community,diet,drinks,education,family_type,father_work,full_name,gender,height_cm,id,managed_by,manglik,marital_status,mother_tongue,mother_work,moves,photo_path,photo_visibility,profession,prompts,ref,religion,seeking,sisters,smokes,state,status,updated_at';

test('visitors can only read the public profile cards', async () => {
  const r = await c.query(`select table_name, privilege_type from information_schema.table_privileges
                            where grantee = 'anon' and table_schema = 'public' order by 1, 2`);
  assert.deepEqual(r.rows, [{ table_name: 'profile_cards', privilege_type: 'SELECT' }]);
  const cols = await c.query(`select count(*)::int as n from information_schema.column_privileges
                               where grantee = 'anon' and table_schema = 'public' and table_name <> 'profile_cards'`);
  assert.equal(cols.rows[0].n, 0);
});

test('signed-in people hold exactly the expected table rights', async () => {
  const r = await c.query(`select table_name, string_agg(privilege_type, ',' order by privilege_type) as p
                             from information_schema.table_privileges
                            where grantee = 'authenticated' and table_schema = 'public' group by 1`);
  assert.deepEqual(Object.fromEntries(r.rows.map((x) => [x.table_name, x.p])), TABLES);
});

test('signed-in people read profiles column by column, never the private ones', async () => {
  const r = await c.query(`select string_agg(column_name, ',' order by column_name) as cols from information_schema.column_privileges
                            where grantee = 'authenticated' and privilege_type = 'SELECT' and table_schema = 'public' and table_name = 'profiles'`);
  assert.equal(r.rows[0].cols, PROFILE_COLUMNS);
  for (const secret of ['date_of_birth', 'is_member', 'member_since', 'consent_at', 'created_at', 'review_changes']) {
    assert.ok(!PROFILE_COLUMNS.split(',').includes(secret), secret);
  }
});

test('no function in public is callable by visitors except the few meant for them', async () => {
  const r = await c.query(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                            where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute') order by 1`);
  // pgcrypto's own functions are left out (they live in public in the local stub, in "extensions" on Supabase).
  const ours = [...new Set(r.rows.map((x) => x.proname))].filter((n) => !PGCRYPTO.test(n));
  assert.ok(!ours.some((n) => /^admin_|record_view|digest_|astro_take|my_|set_hide/.test(n)), 'a team, server or member function is open to visitors');
  // Each of these answers only about the caller (nothing for a visitor) or only public facts (round 309),
  // or is a trigger function, which cannot be called directly.
  assert.deepEqual(ours, ANON_OK);
});
