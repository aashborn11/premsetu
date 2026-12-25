// The tick means the team did all four checks; nobody learns more than that about someone they cannot see.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
const SNEHA = '00000000-0000-4000-8000-000000002002';
const TEAM = '00000000-0000-4000-8000-0000000000a1';
let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });
const one = async (sql, p = []) => Object.values((await c.query(sql, p)).rows[0] ?? {})[0];
const tick = (kinds) => c.query(`insert into public.team_checks (user_id, kind) select $1, unnest($2::text[]) on conflict do nothing`, [SNEHA, kinds]);
const inTx = async (fn) => { await c.query('begin'); try { await fn(); } finally { await c.query('rollback'); } };
const act = async (who) => {
  await c.query(`set local role ${who === 'anon' ? 'anon' : 'authenticated'}`);
  await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [who === 'anon' ? '' : who]);
};

test('three checks are not enough; the fourth brings the tick, a home visit is extra', () => inTx(async () => {
  await tick(['id', 'address', 'photo', 'visit']);
  await act(ROHAN);
  assert.equal(await one(`select public.is_checked($1)`, [SNEHA]), false);
  assert.deepEqual(await one(`select public.checks_of($1)`, [SNEHA]), ['id', 'address', 'photo', 'visit']);
  await c.query('reset role');
  await tick(['call']);
  await act('anon');
  assert.equal(await one(`select public.is_checked($1)`, [SNEHA]), true, 'visitors see the tick too');
}));

test('visitors cannot ask which checks are done', () => as(c, 'anon', () => assert.rejects(c.query(`select public.checks_of($1)`, [SNEHA]), /permission denied/)));

test('a hidden or blocked person gives no answer, except to themselves', () => inTx(async () => {
  await tick(['id', 'address', 'photo', 'call']);
  await c.query(`insert into public.blocks (blocker_id, blocked_id) values ($1, $2)`, [SNEHA, ROHAN]);
  await act(ROHAN);
  assert.equal(await one(`select public.is_checked($1)`, [SNEHA]), false, 'blocked');
  assert.deepEqual(await one(`select public.checks_of($1)`, [SNEHA]), [], 'blocked');
  await c.query('reset role');
  await c.query(`delete from public.blocks`);
  await c.query(`update public.profiles set status = 'hidden' where id = $1`, [SNEHA]);
  await act(ROHAN);
  assert.equal(await one(`select public.is_checked($1)`, [SNEHA]), false, 'hidden');
  await act(SNEHA);
  assert.equal(await one(`select public.is_checked($1)`, [SNEHA]), true, 'own');
  assert.equal((await one(`select public.checks_of($1)`, [SNEHA])).length, 4, 'own');
}));

test('the table itself is still closed to other members', () => inTx(async () => {
  await tick(['id']);
  await act(ROHAN);
  assert.equal(await one(`select count(*)::int from public.team_checks`), 0);
  await act(TEAM);
  assert.equal(await one(`select count(*)::int from public.team_checks`), 1);
}));
