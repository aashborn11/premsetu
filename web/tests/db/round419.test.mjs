// Rights on a real Supabase project. Projects made after May 30, 2026 give the API roles nothing by themselves; older ones gave
// everything. The migrations must end with the same rights on both, and the server must be able to do its work on the new kind.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

let fresh; let old;
before(async () => { [fresh, old] = await Promise.all([startDb({ seed: true }), startDb({ seed: true, oldDefaults: true })]); });
after(async () => { await fresh?.stop(); await old?.stop(); });

const ROLES = `unnest(array['anon', 'authenticated', 'service_role']) r`;
const RIGHTS = `
  select 'table ' || c.relname || ' ' || r || ' ' || p as x
    from pg_class c, ${ROLES}, unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) p
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v') and has_table_privilege(r, c.oid, p)
  union all
  select 'column ' || c.relname || '.' || a.attname || ' ' || r || ' ' || p
    from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped, ${ROLES}, unnest(array['SELECT', 'INSERT', 'UPDATE']) p
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v') and has_column_privilege(r, c.oid, a.attnum, p)
  union all
  select 'sequence ' || c.relname || ' ' || r || ' ' || p from pg_class c, ${ROLES}, unnest(array['USAGE', 'SELECT', 'UPDATE']) p
   where c.relnamespace = 'public'::regnamespace and c.relkind = 'S' and has_sequence_privilege(r, c.oid, p)
  union all
  select 'function ' || p.oid::regprocedure || ' ' || r from pg_proc p, ${ROLES}
   where p.pronamespace = 'public'::regnamespace and has_function_privilege(r, p.oid, 'execute')
  order by 1`;
const rights = async (db) => (await db.client.query(RIGHTS)).rows.map((r) => r.x);

test('a new and an old Supabase project end with exactly the same rights', async () => {
  const [a, b] = [await rights(fresh), await rights(old)];
  assert.deepEqual(a, b);
  assert.ok(a.length > 300);
});

test('the server can read and write every table it owns the work of, and call every function', async () => {
  const { rows } = await fresh.client.query(`select c.relname as t from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
     and not (has_table_privilege('service_role', c.oid, 'SELECT') and has_table_privilege('service_role', c.oid, 'INSERT')
          and has_table_privilege('service_role', c.oid, 'UPDATE') and has_table_privilege('service_role', c.oid, 'DELETE'))`);
  assert.deepEqual(rows, []);
  const f = await fresh.client.query(`select p.oid::regprocedure::text as f from pg_proc p where p.pronamespace = 'public'::regnamespace and not has_function_privilege('service_role', p.oid, 'execute')`);
  assert.deepEqual(f.rows, []);
});

test('every table has row rules switched on', async () => {
  const { rows } = await fresh.client.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`);
  assert.deepEqual(rows, []);
});

test('a sign-up, its payment and its plan go through as the server on a new project', async () => {
  const c = fresh.client;
  const ID = '7b0e8c1e-1111-4222-8333-444455556666';
  await c.query(`insert into auth.users (id, email) values ($1, 'new@premsetu.test')`, [ID]);
  await as(c, 'service', async () => {
    await c.query(`insert into public.profiles (id, full_name, gender, seeking, date_of_birth, managed_by, status, is_member, consent_at)
                   values ($1, 'Nisha Rawat', 'female', 'male', '1996-02-03', 'self', 'draft', false, now())`, [ID]);
    await c.query(`insert into public.profile_contacts (id, phone) values ($1, '+910000000099')`, [ID]);
    await c.query(`insert into public.audit_log (actor_id, action, target_id) values ($1, 'account.created', $1)`, [ID]);
    await c.query(`insert into public.payments (user_id, provider, provider_order_id, amount_paise, product) values ($1, 'cashfree', 'ps_test', 49900, 'silver')`, [ID]);
    assert.equal((await c.query(`select public.complete_payment('ps_test') as u`)).rows[0].u, ID);
    assert.equal((await c.query(`select plan from public.memberships where user_id = $1`, [ID])).rows[0].plan, 'silver');
  });
});
