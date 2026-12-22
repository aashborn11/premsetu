// Reporting someone, with the very statement the site runs. (Round 397: it used to name its conflict columns, which needs the
// right to read reports; members do not have it, so every report failed. The older tests used a plain insert and missed it.)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startDb, as } from './localdb.mjs';

const ARJUN = '00000000-0000-4000-8000-000000001002';
const SNEHA = '00000000-0000-4000-8000-000000002002';
let db; let c; let sql;
before(async () => {
  db = await startDb({ seed: true }); c = db.client;
  const src = await readFile(new URL('../../lib/data.ts', import.meta.url), 'utf8');
  sql = /insert into public\.reports[^`]+/.exec(src)[0];
});
after(async () => { await db?.stop(); });

test('a member can report someone; a second report while the first is open changes nothing and does not fail', async () => {
  await as(c, ARJUN, async () => {
    assert.equal((await c.query(sql, [SNEHA, 'Asked for money'])).rowCount, 1);
    assert.equal((await c.query(sql, [SNEHA, 'Asked again'])).rowCount, 0);
  });
});

test('nobody can report themselves, and a visitor cannot report', async () => {
  await as(c, ARJUN, async () => { await assert.rejects(c.query(sql, [ARJUN, 'me']), /row-level security/); });
  await as(c, 'anon', async () => { await assert.rejects(c.query(sql, [SNEHA, 'x']), /permission denied/); });
});
