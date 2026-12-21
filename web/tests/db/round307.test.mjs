// The rule helpers answer only about yourself (or a pair you are in); the server and admins get every answer.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ROHAN = '00000000-0000-4000-8000-000000001001';
const ARJUN = '00000000-0000-4000-8000-000000001002';
const ADITI = '00000000-0000-4000-8000-000000002001';
let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

const ask = (a, b) => c.query(
  `select public.is_matched($1, $2) as matched, public.is_blocked($1, $2) as blocked, public.is_member($1) as member,
          public.is_registered($1) as registered, public.interests_sent_today($1) as sent, public.interest_limit($1) as lim`, [a, b]).then((r) => r.rows[0]);

test('strangers and visitors learn nothing about who matched, blocked or paid', async () => {
  for (const who of ['anon', ARJUN]) {
    const r = await as(c, who, () => ask(ROHAN, ADITI));
    assert.deepEqual(r, { matched: false, blocked: false, member: false, registered: false, sent: 0, lim: 0 }, who);
  }
});

test('the person themselves, and the server, still get the real answers', async () => {
  const mine = await as(c, ROHAN, () => ask(ROHAN, ADITI));
  assert.equal(mine.matched, true);
  assert.equal(mine.member, true);
  const server = await as(c, 'service', () => ask(ROHAN, ADITI));
  assert.equal(server.matched, true);
  assert.equal(server.sent, mine.sent);
});

test('the other side of a pair can ask about it too', async () => {
  const r = await as(c, ADITI, () => ask(ROHAN, ADITI));
  assert.equal(r.matched, true);
  assert.equal(r.member, false, 'Aditi must not learn Rohan\'s membership');
});
