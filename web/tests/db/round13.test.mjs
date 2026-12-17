// Round 13: "who sees my photo": all members, or only people I have matched with.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001'; // member, matched with Aditi
const KARAN = '00000000-0000-4000-8000-000000001003'; // not a member
const ADITI = '00000000-0000-4000-8000-000000002001'; // member, matched with Rohan
const PRIYA = '00000000-0000-4000-8000-000000002003';
const SNEHA = '00000000-0000-4000-8000-000000002002';

let db, c;
before(async () => {
  db = await startDb({ seed: true });
  c = db.client;
  // Set up as the database owner: Priya becomes a member who is not matched with Aditi.
  await c.query(`update profiles set is_member = true, member_since = now() where id = $1`, [PRIYA]);
});
after(async () => { await db?.stop(); });
const one = async (sql, p = []) => (await c.query(sql, p)).rows[0];
const visible = (pid) => one(`select public.photo_visible($1) as v`, [pid]).then((r) => r.v);

test('by default every member may see a photo; non-members may not', async () => {
  await as(c, PRIYA, async () => assert.equal(await visible(ADITI), true));
  await as(c, KARAN, async () => assert.equal(await visible(ROHAN), false));
  await as(c, 'anon', async () => {
    await assert.rejects(c.query(`select public.photo_visible($1)`, [ADITI]), /permission denied/);
  });
});

test('"only my matches": a match sees it, other members do not, the owner always does', async () => {
  await as(c, ADITI, async () => {
    const r = await c.query(`update profiles set photo_visibility = 'matches' where id = auth.uid() returning status`);
    assert.equal(r.rows[0].status, 'approved', 'a privacy setting sent the live profile back to review');
    assert.equal(await visible(ADITI), true, 'owner cannot see own photo');

    await c.query(`set local role postgres`);
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [ROHAN]);
    await c.query(`set local role authenticated`);
    assert.equal(await visible(ADITI), true, 'her match cannot see it');

    await c.query(`set local role postgres`);
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [PRIYA]);
    await c.query(`set local role authenticated`);
    assert.equal(await visible(ADITI), false, 'an unmatched member can see it');
    const card = await one(`select photo_for_matches from profile_cards where id = $1`, [ADITI]);
    assert.equal(card.photo_for_matches, true, 'the card does not say "after you match"');
  });
});

test('other edits to a live profile still go back to review', async () => {
  await as(c, SNEHA, async () => {
    const r = await c.query(`update profiles set city = 'Madurai', photo_visibility = 'matches' where id = auth.uid() returning status`);
    assert.equal(r.rows[0].status, 'pending_review');
  });
});

test('only the two allowed values', async () => {
  await as(c, SNEHA, async () => {
    await assert.rejects(c.query(`update profiles set photo_visibility = 'everyone' where id = auth.uid()`), /profiles_photo_visibility/);
  });
});
