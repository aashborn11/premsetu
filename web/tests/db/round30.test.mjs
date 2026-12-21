// Round 30: profile prompts. The DB checks the shape; editing a live profile's prompts
// sends it back to review; cards (non-members, signed-out) never carry prompts.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001'; // member, approved
const KARAN = '00000000-0000-4000-8000-000000001003'; // not a member
const ADITI = '00000000-0000-4000-8000-000000002001'; // approved, has prompts in the seed

let db, c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });
const setP = (v) => c.query(`update profiles set prompts = $1::jsonb where id = auth.uid() returning status::text`, [v]);

test('the database refuses badly shaped prompts', async () => {
  const bad = [
    '{}',                                                     // not an array
    '[{"q":"sunday","a":"x"},{"q":"food","a":"x"},{"q":"laugh","a":"x"},{"q":"values","a":"x"}]', // 4
    '[{"q":"nope","a":"x"}]',                                 // unknown question
    '[{"q":"sunday","a":""}]',                                // empty answer
    `[{"q":"sunday","a":"${'x'.repeat(201)}"}]`,              // too long
    '[{"q":"sunday","a":"x"},{"q":"sunday","a":"y"}]',        // same question twice
    '[{"q":"sunday","a":"x","phone":"9876543210"}]',          // extra key
    '[{"q":"sunday","a":5}]',                                 // not text
    '["sunday"]',                                             // not an object
  ];
  for (const v of bad) {
    await as(c, KARAN, () => assert.rejects(setP(v), /profiles_prompts_(ok|no_contact)/, `accepted ${v}`));
  }
  await as(c, KARAN, async () => {
    const r = await setP('[{"q":"sunday","a":"Chai and cricket."}]');
    assert.equal(r.rowCount, 1);
  });
});

test('changing prompts on a live profile sends it back to review', async () => {
  await as(c, ROHAN, async () => {
    const r = await setP('[{"q":"food","a":"Dhokla, every time."}]');
    assert.equal(r.rows[0].status, 'pending_review');
  });
});

test('members read prompts; the public card has no prompts column', async () => {
  await as(c, ROHAN, async () => {
    const r = (await c.query(`select jsonb_array_length(prompts) n from profiles where id = $1`, [ADITI])).rows;
    assert.deepEqual(r, [{ n: 2 }]);
  });
  await as(c, 'anon', async () => {
    await assert.rejects(c.query(`select prompts from profile_cards where id = $1`, [ADITI]), /column "prompts" does not exist/);
  });
  await as(c, 'anon', async () => {
    const r = (await c.query(`select id from profiles where id = $1`, [ADITI])).rows;
    assert.equal(r.length, 0, 'anon can read profiles');
  });
});
