// Rate limits: only the server may count hits, and the limit holds.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb, as } from './localdb.mjs';

const ARJUN = '00000000-0000-4000-8000-000000001002';
let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

test('visitors and members cannot call rate_take or read rate_hits', async () => {
  for (const who of ['anon', ARJUN]) {
    await as(c, who, async () => {
      await assert.rejects(c.query(`select public.rate_take('x', 1, interval '1 minute')`), /permission denied/);
    });
    await as(c, who, async () => {
      await assert.rejects(c.query(`select public.rate_peek('x', 1, interval '1 minute')`), /permission denied/);
    });
    await as(c, who, async () => {
      await assert.rejects(c.query('select * from public.rate_hits'), /permission denied/);
    });
  }
});

test('the server gets max hits per window, then a refusal', async () => {
  await as(c, 'service', async () => {
    const take = async () => (await c.query(`select public.rate_take('k1', 3, interval '1 hour') as ok`)).rows[0].ok;
    assert.deepEqual([await take(), await take(), await take(), await take()], [true, true, true, false]);
    const other = (await c.query(`select public.rate_take('k2', 3, interval '1 hour') as ok`)).rows[0].ok;
    assert.equal(other, true, 'keys are counted apart');
  });
});

test('rate_peek says whether a key is under its limit without counting', async () => {
  await c.query('begin');
  try {
    const peek = async () => (await c.query(`select public.rate_peek('p1', 2, interval '1 hour') as ok`)).rows[0].ok;
    assert.equal(await peek(), true);
    assert.equal(await peek(), true, 'peeking does not count');
    await c.query(`select public.rate_take('p1', 2, interval '1 hour')`);
    await c.query(`select public.rate_take('p1', 2, interval '1 hour')`);
    assert.equal(await peek(), false, 'two failures reach a limit of 2');
  } finally { await c.query('rollback'); }
});
