// Round 8: interest rows can only change in the ways the app intends, plus the interest note.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001'; // member
const ARJUN = '00000000-0000-4000-8000-000000001002'; // has a pending interest to Sneha
const KARAN = '00000000-0000-4000-8000-000000001003';
const SNEHA = '00000000-0000-4000-8000-000000002002';
const PRIYA = '00000000-0000-4000-8000-000000002003';

let db, c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });
const rows = async (sql, p = []) => (await c.query(sql, p)).rows;

test('the receiver cannot swap who sent an interest (no fake matches)', async () => {
  await as(c, SNEHA, async () => {
    await assert.rejects(
      c.query(`update interests set from_id = $1, status = 'accepted' where from_id = $2 and to_id = $3`, [KARAN, ARJUN, SNEHA]),
      /permission denied/);
  });
  await as(c, SNEHA, async () => {
    await assert.rejects(
      c.query(`update interests set note = 'changed' where from_id = $1`, [ARJUN]), /permission denied/);
  });
  await as(c, SNEHA, async () => {
    const r = await c.query(`update interests set status = 'accepted', responded_at = now() where from_id = $1 and to_id = $2`, [ARJUN, SNEHA]);
    assert.equal(r.rowCount, 1, 'a plain accept must still work');
  });
});

test('a sender cannot backdate an interest to dodge the daily limit, or send it pre-accepted', async () => {
  await as(c, ROHAN, async () => {
    await assert.rejects(
      c.query(`insert into interests (from_id, to_id, created_at) values ($1, $2, now() - interval '2 days')`, [ROHAN, PRIYA]),
      /permission denied/);
  });
  await as(c, ROHAN, async () => {
    await assert.rejects(
      c.query(`insert into interests (from_id, to_id, status) values ($1, $2, 'accepted')`, [ROHAN, PRIYA]),
      /permission denied|row-level security/);
  });
});

test('an interest can carry a short note, seen by both sides only', async () => {
  await as(c, ROHAN, async () => {
    await c.query(`insert into interests (from_id, to_id, note) values ($1, $2, 'Our families are both from Gujarat.')`, [ROHAN, PRIYA]);
    await c.query(`set local role postgres`);
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [PRIYA]);
    await c.query(`set local role authenticated`);
    const [r] = await rows(`select note from interests where from_id = $1`, [ROHAN]);
    assert.equal(r?.note, 'Our families are both from Gujarat.', 'receiver cannot read the note');
    await c.query(`set local role postgres`);
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [KARAN]);
    await c.query(`set local role authenticated`);
    assert.equal((await rows(`select note from interests where from_id = $1 and to_id = $2`, [ROHAN, PRIYA])).length, 0, 'a third person saw it');
  });
  await as(c, ROHAN, async () => {
    await assert.rejects(
      c.query(`insert into interests (from_id, to_id, note) values ($1, $2, $3)`, [ROHAN, PRIYA, 'x'.repeat(301)]), /check/);
  });
});

test('a profile can only point at a photo in its own folder', async () => {
  await as(c, SNEHA, async () => {
    await assert.rejects(
      c.query(`update profiles set photo_path = $1 where id = $2`, [`${ROHAN}/main-1.jpg`, SNEHA]), /check/);
  });
  await as(c, SNEHA, async () => {
    const r = await c.query(`update profiles set photo_path = $1 where id = $2`, [`${SNEHA}/main-1.jpg`, SNEHA]);
    assert.equal(r.rowCount, 1, 'own folder must still work');
  });
});

test('reports cannot be filed pre-resolved; blocks cannot be moved to someone else', async () => {
  await as(c, SNEHA, async () => {
    await assert.rejects(
      c.query(`insert into reports (reporter_id, reported_id, reason, resolved_at) values ($1, $2, 'fake profile', now())`, [SNEHA, KARAN]),
      /permission denied/);
  });
  await as(c, SNEHA, async () => {
    await c.query(`insert into reports (reporter_id, reported_id, reason) values ($1, $2, 'fake profile')`, [SNEHA, KARAN]);
  });
  await as(c, SNEHA, async () => {
    await c.query(`insert into blocks (blocker_id, blocked_id) values ($1, $2)`, [SNEHA, KARAN]);
    await assert.rejects(c.query(`update blocks set blocked_id = $1 where blocker_id = $2`, [ROHAN, SNEHA]), /permission denied/);
  });
  await as(c, SNEHA, async () => {
    await c.query(`insert into blocks (blocker_id, blocked_id) values ($1, $2)`, [SNEHA, KARAN]);
    const r = await c.query(`delete from blocks where blocker_id = $1`, [SNEHA]);
    assert.equal(r.rowCount, 1, 'unblock must still work');
  });
});
