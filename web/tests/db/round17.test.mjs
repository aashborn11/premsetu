// Round 17: two uploads at the same moment cannot get past the 4-photo limit.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import { startDb } from './localdb.mjs';

const PRIYA = '00000000-0000-4000-8000-000000002003';
const path = (n) => `${PRIYA}/extra-${n}.jpg`;

let db, c, c2;
before(async () => {
  db = await startDb({ seed: true });
  c = db.client;
  c2 = new pg.Client({ host: '127.0.0.1', port: db.port, user: 'postgres', password: 'pw', database: 'postgres' });
  await c2.connect();
  await c.query(`alter table profile_photos disable trigger profile_photos_added`);
  await c.query(`insert into profile_photos (profile_id, path) values ($1, $2), ($1, $3), ($1, $4)`, [PRIYA, path(1), path(2), path(3)]);
  await c.query(`alter table profile_photos enable trigger profile_photos_added`);
});
after(async () => { await c2?.end(); await db?.stop(); });

const asPriya = async (cl) => {
  await cl.query('begin');
  await cl.query(`select set_config('request.jwt.claim.sub', $1, true)`, [PRIYA]);
  await cl.query('set local role authenticated');
};

test('two uploads at the same moment: the second waits, then is refused', async () => {
  await asPriya(c);
  await asPriya(c2);
  await c.query(`insert into profile_photos (path) values ($1)`, [path(4)]); // 4th: allowed, holds the lock
  const second = c2.query(`insert into profile_photos (path) values ($1)`, [path(5)]).then(() => 'in', (e) => e.message);
  await new Promise((r) => setTimeout(r, 300));
  await c.query('commit');
  const r = await second;
  await c2.query('rollback');
  assert.match(r, /at most 4/, `the racing 5th photo got in (${r})`);
  const n = (await c.query(`select count(*)::int n from profile_photos where profile_id = $1`, [PRIYA])).rows[0].n;
  assert.equal(n, 4);
});
