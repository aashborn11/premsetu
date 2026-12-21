// Daily reminder: who is due, and that only the server can ask.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
const ARJUN = '00000000-0000-4000-8000-000000001002';
const KARAN = '00000000-0000-4000-8000-000000001003';
const SNEHA = '00000000-0000-4000-8000-000000002002';
let db; let c;
const due = async () => (await c.query(`select user_id, waiting from public.digest_due()`)).rows;
before(async () => {
  db = await startDb({ seed: true }); c = db.client;
  await c.query(`update public.interests set created_at = now() - interval '2 days' where status = 'pending'`);
});
after(async () => { await db?.stop(); });

test('only the server can see who is due or mark a reminder sent', async () => {
  for (const who of ['anon', ROHAN]) {
    await as(c, who, async () => { await assert.rejects(c.query(`select * from public.digest_due()`), /permission denied/); });
    await as(c, who, async () => { await assert.rejects(c.query(`select public.digest_sent($1)`, [ROHAN]), /permission denied/); });
    await as(c, who, async () => { await assert.rejects(c.query(`select * from public.digest_log`), /permission denied/); });
  }
});

test('people with interest waiting over a day are due, with the count', async () => {
  const d = await due();
  const sneha = d.find((r) => r.user_id === SNEHA);
  assert.ok(sneha && sneha.waiting >= 1, `Sneha has interest waiting from Arjun: ${JSON.stringify(d)}`);
});

test('after a reminder, not again for 3 days', async () => {
  await c.query(`select public.digest_sent($1)`, [SNEHA]);
  assert.ok(!(await due()).some((r) => r.user_id === SNEHA));
  await c.query(`update public.digest_log set last_sent = now() - interval '4 days' where user_id = $1`, [SNEHA]);
  assert.ok((await due()).some((r) => r.user_id === SNEHA));
});

test('no reminder if interest emails are off, or the sender is blocked', async () => {
  await c.query(`insert into public.email_prefs (id, on_interest) values ($1, false) on conflict (id) do update set on_interest = false`, [SNEHA]);
  assert.ok(!(await due()).some((r) => r.user_id === SNEHA), 'emails off');
  await c.query(`update public.email_prefs set on_interest = true where id = $1`, [SNEHA]);
  await c.query(`insert into public.blocks (blocker_id, blocked_id) values ($1, $2) on conflict do nothing`, [SNEHA, ARJUN]);
  const s = (await due()).find((r) => r.user_id === SNEHA);
  const fromArjunOnly = !s;
  const { rows } = await c.query(`select count(*)::int n from public.interests where to_id = $1 and status = 'pending' and from_id <> $2`, [SNEHA, ARJUN]);
  assert.ok(fromArjunOnly || rows[0].n > 0, 'a blocked sender does not count');
});

test('fresh interest (under a day) does not trigger a reminder', async () => {
  await c.query(`delete from public.digest_log`);
  await c.query(`insert into public.interests (from_id, to_id) values ($1, $2) on conflict do nothing`, [KARAN, ROHAN]);
  await c.query(`update public.interests set created_at = now() where from_id = $1 and to_id = $2`, [KARAN, ROHAN]);
  const r = (await due()).find((x) => x.user_id === ROHAN);
  const { rows } = await c.query(`select count(*)::int n from public.interests where to_id = $1 and status = 'pending' and created_at < now() - interval '1 day'`, [ROHAN]);
  assert.equal(r?.waiting ?? 0, rows[0].n);
});
