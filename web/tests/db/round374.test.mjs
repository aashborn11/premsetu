// "Download my data" must cover every table that holds something about a person. This finds every table
// linked to a profile or account and checks the export reads it, or that it is left out on purpose, with why.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startDb } from './localdb.mjs';

let db; let c;
before(async () => { db = await startDb({ seed: true }); c = db.client; });
after(async () => { await db?.stop(); });

// Read through a helper function instead of the table, or left out on purpose.
const VIA = {
  team_notes: "the team's own short notes, like the private note in the log; the file says to ask for them",
  activity: 'days_since_last_active (through a helper)',
  profile_views: 'profiles_you_viewed (my_views_made)',
  view_prefs: 'seen_by_others_setting (my_hide_views)',
  admin_users: 'team membership, not a member record',
  reports: 'kept by the team for safety; the file says so and how to ask for them',
};

test('every table about a person is in the data export', async () => {
  const r = await c.query(`select distinct cl.relname as t from pg_constraint co
      join pg_class cl on cl.oid = co.conrelid join pg_class rf on rf.oid = co.confrelid join pg_namespace n on n.oid = rf.relnamespace
     where co.contype = 'f' and ((n.nspname = 'public' and rf.relname = 'profiles') or (n.nspname = 'auth' and rf.relname = 'users'))`);
  const src = await readFile(new URL('../../lib/data.ts', import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('export async function myDataExport'));
  const body = fn.slice(0, fn.indexOf('\n}\n'));
  const missing = r.rows.map((x) => x.t).filter((t) => !(t in VIA) && !new RegExp(`public\\.${t}\\b`).test(body));
  assert.deepEqual(missing, [], 'add these to myDataExport, or to VIA with the reason');
});
