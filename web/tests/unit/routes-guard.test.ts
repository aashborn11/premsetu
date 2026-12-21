import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Every route handler (app/**/route.ts) answers anyone who knows its address. Each must be listed here with
// what guards it; a new route that is not listed fails this test.
function routes(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) routes(p, out);
    else if (/^route\.tsx?$/.test(n)) out.push(p);
  }
  return out;
}

const SIGNED_IN = /getUser\(|currentViewer\(|requireViewer\(/;
const LIMITED = /takeRate\(/;

// [must check the session, must have a rate limit, why]
const GUARDS: Record<string, [boolean, boolean, string]> = {
  "app/api/astro/route.ts": [true, true, "same site only, registered, birth details, topic check, daily allowance"],
  "app/api/cron/digest/route.ts": [false, false, "needs the CRON_SECRET bearer token"],
  "app/api/lang/route.ts": [false, false, "only sets the reader's own language cookie; same-site back link"],
  "app/api/my-data/route.ts": [true, false, "your own data only"],
  "app/api/payments/return/route.ts": [true, true, "your own order only; asks the gateway, so limited"],
  "app/api/payments/webhook/[provider]/route.ts": [false, false, "signature checked with the gateway secret"],
  "app/api/photo/[id]/route.ts": [false, false, "the database decides who may see each photo"],
  "app/auth/confirm/route.ts": [false, false, "single-use token from the email; same-site next"],
  "app/id/route.ts": [false, true, "public cards only; limited per network"],
  "app/me/biodata/image/route.tsx": [true, true, "your own profile; drawn on the server, so limited"],
  "app/me/kundali/image/route.tsx": [true, true, "your own chart; drawn on the server, so limited"],
};

test("every route is listed with its guard", () => {
  const found = routes("app").map((p) => p.replace(/\\/g, "/")).sort();
  assert.deepEqual(found, Object.keys(GUARDS).sort(), "add new routes to GUARDS with the reason");
});

test("each route has the guard it is listed with", () => {
  for (const [file, [auth, limit]] of Object.entries(GUARDS)) {
    const s = readFileSync(file, "utf8");
    if (auth) assert.match(s, SIGNED_IN, `${file} must check the session`);
    if (limit) assert.match(s, LIMITED, `${file} must be rate limited`);
  }
  assert.match(readFileSync("app/api/cron/digest/route.ts", "utf8"), /timingSafeEqual/);
  assert.match(readFileSync("app/api/payments/webhook/[provider]/route.ts", "utf8"), /verify|signature/i);
});
