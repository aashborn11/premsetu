// The team's answer on a profile: only the team writes it, only that member (and the team) reads it.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001'; // live
const ANIKET = '00000000-0000-4000-8000-000000001006'; // waiting for review
const TEAM = '00000000-0000-4000-8000-0000000000a1';
let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });
// "as" rolls back at the end, so each test sends back what it needs itself.
const sendBack = (reasons = ['photo_face', 'contact'], message = ' A photo in daylight works best. ') =>
  c.query(`select public.admin_review($1, 'draft', null, $2, $3) as r`, [ANIKET, reasons, message]).then((x) => x.rows[0].r);
const become = (who) => c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [who]);

test('only the team can answer, and nobody writes the table directly', async () => {
  for (const who of [ANIKET, ROHAN]) {
    await as(c, who, async () => { await assert.rejects(sendBack(), /admin only/); });
    for (const sql of [`insert into public.review_replies (user_id) values ('${ANIKET}')`, `update public.review_replies set message = 'x'`, `delete from public.review_replies`]) {
      await as(c, who, async () => { await assert.rejects(c.query(sql), /permission denied/); });
    }
  }
  await as(c, 'anon', async () => { await assert.rejects(sendBack(), /permission denied/); });
  await as(c, 'anon', async () => { await assert.rejects(c.query('select 1 from public.review_replies'), /permission denied/); });
});

test('sending back: status, reasons, a trimmed message and the log; once only counts as news once', async () => {
  await as(c, TEAM, async () => {
    assert.equal(await sendBack(), 'sent_back');
    const { rows: [r] } = await c.query(`select reasons, message from public.review_replies where user_id = $1`, [ANIKET]);
    assert.deepEqual(r, { reasons: ['photo_face', 'contact'], message: 'A photo in daylight works best.' });
    const { rows: [l] } = await c.query(`select detail from public.audit_log where target_id = $1 and action = 'profile.status' order by at desc limit 1`, [ANIKET]);
    assert.deepEqual(l.detail, { status: 'draft', note: 'photo_face, contact' });
    assert.equal(await sendBack(), null, 'already back with the member: no second email');
  });
});

test('the member reads their own answer; another member sees nothing', async () => {
  await as(c, TEAM, async () => {
    await sendBack();
    await become(ANIKET);
    assert.equal((await c.query(`select 1 from public.review_replies`)).rows.length, 1);
    await become(ROHAN);
    assert.equal((await c.query(`select 1 from public.review_replies`)).rows.length, 0);
  });
});

test('approving clears the answer and says whether it is new or an edit', async () => {
  await as(c, TEAM, async () => {
    await sendBack();
    const say = async (id) => (await c.query(`select public.admin_review($1, 'approved') as r`, [id])).rows[0].r;
    assert.equal(await say(ANIKET), 'live');
    assert.equal((await c.query(`select 1 from public.review_replies`)).rows.length, 0);
    assert.equal(await say(ANIKET), null, 'already live');
    assert.equal(await say(ROHAN), null);
  });
  await as(c, ROHAN, async () => {
    await c.query(`update public.profiles set city = 'Kochi' where id = $1`, [ROHAN]);
    await become(TEAM);
    assert.equal((await c.query(`select public.admin_review($1, 'approved') as r`, [ROHAN])).rows[0].r, 'changes_live');
  });
});

test('unknown reasons, long messages and other statuses are refused; an unknown person changes nothing', async () => {
  await as(c, TEAM, async () => { await assert.rejects(sendBack(['ugly']), /check constraint/); });
  await as(c, TEAM, async () => { await assert.rejects(sendBack([], 'x'.repeat(301)), /check constraint/); });
  await as(c, TEAM, async () => { await assert.rejects(c.query(`select public.admin_review($1, 'pending_review')`, [ANIKET]), /not a decision/); });
  await as(c, TEAM, async () => { assert.equal((await c.query(`select public.admin_review('00000000-0000-4000-8000-00000000ffff', 'approved') as r`)).rows[0].r, null); });
});
