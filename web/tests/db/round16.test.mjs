// Round 16: up to 4 more photos, under the same "who sees my photo" rule, checked by the team.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001'; // member, matched with Aditi
const KARAN = '00000000-0000-4000-8000-000000001003'; // not a member
const ADITI = '00000000-0000-4000-8000-000000002001'; // member, matched with Rohan
const PRIYA = '00000000-0000-4000-8000-000000002003';
const SNEHA = '00000000-0000-4000-8000-000000002002';
const path = (id, n) => `${id}/extra-${n}.jpg`;

let db, c;
before(async () => {
  db = await startDb({ seed: true });
  c = db.client;
  await c.query(`update profiles set is_member = true, member_since = now() where id = $1`, [PRIYA]);
  // Aditi already has two extra photos (set up as the owner, so her profile stays live).
  await c.query(`alter table profile_photos disable trigger profile_photos_added`);
  await c.query(`insert into profile_photos (profile_id, path) values ($1, $2), ($1, $3)`, [ADITI, path(ADITI, 1), path(ADITI, 2)]);
  await c.query(`alter table profile_photos enable trigger profile_photos_added`);
});
after(async () => { await db?.stop(); });
const count = async (pid) => Number((await c.query(`select count(*) n from profile_photos where profile_id = $1`, [pid])).rows[0].n);

test('a new photo must be in your own folder, and sends a live profile back to review', async () => {
  await as(c, SNEHA, async () => {
    await assert.rejects(c.query(`insert into profile_photos (path) values ($1)`, [path(ADITI, 9)]), /profile_photos_own_folder/);
  });
  await as(c, SNEHA, async () => {
    await c.query(`insert into profile_photos (path) values ($1)`, [path(SNEHA, 1)]);
    const r = await c.query(`select status from profiles where id = auth.uid()`);
    assert.equal(r.rows[0].status, 'pending_review');
  });
});

test('you cannot add a photo for someone else', async () => {
  await as(c, SNEHA, async () => {
    await assert.rejects(c.query(`insert into profile_photos (profile_id, path) values ($1, $2)`, [ADITI, path(ADITI, 9)]), /permission denied/);
  });
});

test('at most 4 more photos', async () => {
  await as(c, ADITI, async () => {
    await c.query(`insert into profile_photos (path) values ($1), ($2)`, [path(ADITI, 3), path(ADITI, 4)]);
    assert.equal(await count(ADITI), 4);
    await assert.rejects(c.query(`insert into profile_photos (path) values ($1)`, [path(ADITI, 5)]), /at most 4/);
  });
});

test('members see them, non-members and signed-out visitors do not', async () => {
  await as(c, PRIYA, async () => assert.equal(await count(ADITI), 2));
  await as(c, KARAN, async () => assert.equal(await count(ADITI), 0));
  await as(c, 'anon', async () => {
    await assert.rejects(c.query(`select * from profile_photos`), /permission denied/);
  });
});

test('"only my matches" covers the extra photos too', async () => {
  await as(c, ADITI, async () => {
    await c.query(`update profiles set photo_visibility = 'matches' where id = auth.uid()`);
    await c.query(`set local role postgres`);
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [PRIYA]);
    await c.query(`set local role authenticated`);
    assert.equal(await count(ADITI), 0, 'an unmatched member can see them');
    await c.query(`set local role postgres`);
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [ROHAN]);
    await c.query(`set local role authenticated`);
    assert.equal(await count(ADITI), 2, 'her match cannot see them');
  });
});

test('photos cannot be edited, only removed by their owner', async () => {
  await as(c, ADITI, async () => {
    await assert.rejects(c.query(`update profile_photos set path = $1`, [path(ADITI, 7)]), /permission denied/);
  });
  await as(c, ROHAN, async () => {
    const r = await c.query(`delete from profile_photos where profile_id = $1`, [ADITI]);
    assert.equal(r.rowCount, 0);
  });
  await as(c, ADITI, async () => {
    const r = await c.query(`delete from profile_photos where profile_id = auth.uid()`);
    assert.equal(r.rowCount, 2);
  });
});
