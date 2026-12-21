// "Who viewed my profile": recorded only by the server, shown to members, hidden by the off switch and by blocks.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ADMIN = '00000000-0000-4000-8000-0000000000a1';
const ROHAN = '00000000-0000-4000-8000-000000001001'; // member
const ARJUN = '00000000-0000-4000-8000-000000001002'; // not a member
const KARAN = '00000000-0000-4000-8000-000000001003';
const ANIKET = '00000000-0000-4000-8000-000000001006'; // pending review
const ADITI = '00000000-0000-4000-8000-000000002001'; // member
const SNEHA = '00000000-0000-4000-8000-000000002002';
let db; let c;
const viewersOf = async (who) => { let r; await as(c, who, async () => { r = (await c.query(`select viewer_id from public.my_viewers()`)).rows.map((x) => x.viewer_id); }); return r; };
const countOf = async (who) => { let r; await as(c, who, async () => { r = (await c.query(`select public.my_view_count() as n`)).rows[0].n; }); return r; };

before(async () => {
  db = await startDb({ seed: true }); c = db.client;
  // Set-up as the owner (writes outside `as` persist).
  for (const v of [ADITI, SNEHA, KARAN, ANIKET, ADMIN]) await c.query(`select public.record_view($1, $2)`, [v, ROHAN]);
  await c.query(`select public.record_view($1, $2)`, [ROHAN, ARJUN]);
  await c.query(`select public.record_view($1, $2)`, [SNEHA, ARJUN]);
});
after(async () => { await db?.stop(); });

test('nobody but the server can read, write or record views directly', async () => {
  for (const who of ['anon', ROHAN, ARJUN]) {
    for (const sql of [
      `select * from public.profile_views`,
      `insert into public.profile_views (viewer_id, viewed_id) values ('${ARJUN}', '${ROHAN}')`,
      `delete from public.profile_views`,
      `select * from public.view_prefs`,
      `select public.record_view('${ARJUN}', '${ROHAN}')`,
    ]) {
      await as(c, who, async () => { await assert.rejects(c.query(sql), /permission denied/, `${who}: ${sql}`); });
    }
  }
  await as(c, 'anon', async () => { await assert.rejects(c.query(`select * from public.my_viewers()`), /permission denied/); });
});

test('a member sees who viewed them: live profiles only, never the team', async () => {
  const v = await viewersOf(ROHAN);
  assert.ok(v.includes(ADITI) && v.includes(SNEHA) && v.includes(KARAN), 'live viewers are listed');
  assert.ok(!v.includes(ANIKET), 'a profile waiting for review is not recorded');
  assert.ok(!v.includes(ADMIN), 'the team is never recorded');
});

test('a non-member sees only the count, not who', async () => {
  assert.deepEqual(await viewersOf(ARJUN), []);
  assert.equal(await countOf(ARJUN), 2);
});

test('a block hides the view both ways', async () => {
  await as(c, ROHAN, async () => {
    await c.query(`insert into public.blocks (blocker_id, blocked_id) values ($1, $2)`, [ROHAN, KARAN]);
    const v = (await c.query(`select viewer_id from public.my_viewers()`)).rows.map((x) => x.viewer_id);
    assert.ok(!v.includes(KARAN));
  });
});

test('turning views off removes my past visits and hides who viewed me', async () => {
  await as(c, SNEHA, async () => {
    await c.query(`select public.set_hide_views(true)`);
    assert.equal((await c.query(`select count(*)::int n from public.my_views_made()`)).rows[0].n, 0, 'past visits removed');
    assert.equal((await c.query(`select public.my_view_count() as n`)).rows[0].n, 0);
  });
});

test('the off switch stops new views being recorded', async () => {
  await c.query(`insert into public.view_prefs (user_id, hide_views) values ($1, true) on conflict (user_id) do update set hide_views = true`, [KARAN]);
  await c.query(`delete from public.profile_views where viewer_id = $1`, [KARAN]);
  await c.query(`select public.record_view($1, $2)`, [KARAN, ADITI]);
  const { rows } = await c.query(`select 1 from public.profile_views where viewer_id = $1`, [KARAN]);
  assert.equal(rows.length, 0);
});

test('views older than 90 days are removed for everyone when any new view is noted', async () => {
  await c.query(`update public.profile_views set last_at = now() - interval '100 days' where viewer_id = $1`, [ADITI]);
  await c.query(`select public.record_view($1, $2)`, [ROHAN, SNEHA]);
  const { rows } = await c.query(`select 1 from public.profile_views where viewer_id = $1`, [ADITI]);
  assert.equal(rows.length, 0);
});
