# PremSetu security report

Plain notes on how the site is protected, what was tested, and what is still open. Updated each round.

## How it is protected (already in place before Dec 21)
- **Database rules decide access** (Postgres row-level security). Visitors see only public cards of approved profiles; full profiles only for members; phone numbers only between matched people; photos only through `/api/photo/<id>`, which asks the database first.
- **Every server action** validates input with Zod and takes the user id from the session, never from the form.
- **Passwords**: scrypt hashes (local mode) or Supabase Auth. Login locked for one email after 5 wrong passwords in 15 minutes.
- **Sessions**: signed, httpOnly, SameSite=Lax, Secure cookies; changing the password signs out other browsers.
- **Headers**: Content-Security-Policy (no third-party scripts, no framing), HSTS, nosniff, strict referrer, camera/mic/location off.
- **Uploads**: 5 MB cap, file type checked by its bytes (JPG/PNG/WebP), stored only in the owner's folder.
- **Redirects**: `?next=` and the language switch only go to paths on this site.

## Tests run (latest: Dec 23)
| Check | Result |
|---|---|
| `npm audit` (production packages) | 0 known vulnerabilities |
| Database rule tests (183, real Postgres, each role) | all pass |
| Browser journey test (70 checks, headless Chrome) | all pass |
| Unit tests (116) | all pass |
| Accessibility (axe) on the main pages, light and dark | no problems |
| Content Security Policy while clicking through 24 pages | no violations |
| Git history scanned for keys and tokens | none found |
| Search for raw HTML injection (`dangerouslySetInnerHTML`, `eval`, `new Function`) | none, and a test keeps it that way |
| Review of every database query for values pasted into SQL (injection) | none: every value is a `$n` parameter; only fixed column names and sort orders are built in code |
| Every server action and route checked for its login and rate limit | listed one by one in `tests/unit/actions-guard.test.ts` and `tests/unit/routes-guard.test.ts`; a new one fails the test until it is listed |
| Every database right for visitors and members | exact snapshot in `tests/db/round362.test.mjs` |

## Fixed on Dec 21
- **Round 222**
  - Rate limits by network address: sign-up (5 an hour), login attempts (30 per 15 minutes, stops trying many emails from one place), password-reset requests (5 per 15 minutes). By account: reports (10 a day), UPI payment claims (5 an hour). Stored as hashes only; tested.
  - Photo uploads lose hidden camera data (EXIF, GPS location, XMP, comments) before they are stored. A photo taken at home no longer carries the home's location. Tested for JPG, PNG and WebP.
  - Extra headers: X-Frame-Options DENY, Cross-Origin-Opener-Policy same-origin, upgrade-insecure-requests.
  - The database tests can now run on Linux as root (CI), so they were run here.

- **Round 223: access checks tested on the running site**
  - Signed out: My PremSetu pages send you to login; biodata picture, "download my data" and photos answer 401/404; admin redirects away.
  - Signed in as a non-member: admin redirects away; another person's photo answers 404; draft and pending profiles show "not found" with no name or details.
  - Payment webhook checks the gateway signature on the raw body with a constant-time compare.
  - The repository is public, so the demo's fallback login secret is public too. On the demo this changes nothing (anyone can already tap a sample account, including the sample admin), and real mode refuses to start without its own SESSION_SECRET.

- **Round 224: registration fee and plans**
  - Prices are decided on the server from the product name; the browser never sends an amount. A gateway result grants anything only when its signature checks out and the amount matches the order.
  - What a payment bought is recorded by the server and granted only inside the database (`complete_payment`). Members cannot write their own plan, end date or registration (tested). A repeated webhook grants nothing twice (tested).
  - A draft cannot be sent for review before the registration fee, even by calling the database directly (tested). Plans run out on their end date (tested); interest a day follows the plan (20 or 40), enforced by the database.

- **Round 225–226: kundali, Guna Milan and Jyotish Baba**
  - Birth time and place live in their own table that only the owner can read or write (tested: a match cannot read them, visitors get nothing). The place must be a city id from the list.
  - Guna Milan with another profile is worked out on the server and shows only the score, their Moon sign and nakshatra. Their birth time and place never leave the server. Members only, and only for approved profiles the database already shows them.
  - Chart and Guna Milan maths are plain code (tested against known Sun and Moon positions, new and full moons, the Lahiri ayanamsa and the 36-point rules). The AI only writes the explanation.
  - Jyotish Baba (`/api/astro`): same-site requests only (Origin or the browser's Sec-Fetch-Site), JSON only, signed in, registered, birth details saved. Every question goes through a word filter for love, marriage and kundali first; anything else, or anything that looks like instructions to the AI, gets a fixed reply with **no AI call and nothing counted** (tested in English, Hindi and Hinglish). Then 6 a minute and a daily allowance per person (3 registered, 10 Silver, 25 Gold, 50 Setu Sathi), counted inside the database by the server only (tested). A failed AI call gives the question back.
  - The AI key is read only on the server (`ANTHROPIC_API_KEY` in Vercel); without it the page says "coming soon" and nothing is sent anywhere. The question is wrapped as data, and the AI's instructions tell it to refuse other topics, ignore instructions inside questions, avoid fear, paid remedies, caste and dowry, and give only approximate periods.
  - The written reading is saved once per set of birth details, so revisits cost nothing.

- **Round 229: second pass on the new parts**
  - `/api/astro` from outside the site: another site's Origin, a cross-site request, or no Origin at all answers 403; wrong content type 415; signed out 401; GET 405 (tested with curl).
  - Test payment page: only for the order's own owner, only with the test gateway, and paying twice grants nothing twice.
  - A smaller plan cannot be bought over a bigger one that is still running (the page shows "You have Gold" and the server refuses it), and if an older order for a smaller plan is paid later, the database keeps the bigger plan (tested).

- **Round 237: scripts need a per-visit key**
  - The Content-Security-Policy no longer allows any inline script. Each page visit gets a fresh random nonce; only scripts from this site and scripts carrying that nonce run. Tested in a browser: an injected `<script>` and an `onerror=` handler both stay blocked, and every page still works (sign-up, payment test, client navigation; no console errors).

- **Round 239: limits that suit shared mobile networks, and the full browser test**
  - Many phones in India share one network address. The login limit per address now counts only wrong passwords (checked before, counted after a failure), so good logins never use it up; sign-up allows 20 an hour per address and password-reset requests 10 per 15 minutes. One account still locks after 5 wrong passwords.
  - The full browser journey test (49 checks: sign-up, age rules, photos, prompts, registration fee, review, admin, plans, interest, matches, UPI, blocking, Hindi, dark mode, password change, account deletion, accessibility) passes again. Three things it flagged looked like leaks but were test mistakes (a hidden profile answers "Page not found" with status 200 because pages stream; it shows nothing of the person).

- **Round 241: private files stay on this site**
  - Member photos, the biodata picture and "Download my data" now carry `Cross-Origin-Resource-Policy: same-origin`, so another website cannot even show them inside its own page. (Login cookies are already SameSite=Lax, so this is a second lock.)

- **Round 253: checks on every push**
  - GitHub now runs types, lint, the unit tests and the database access-rule tests on every push that touches the site (`.github/workflows/web-checks.yml`). The first run passed. A change that breaks a security rule shows as a red cross on GitHub.

- **Round 256: easy passwords refused**
  - Sign-up, password reset and password change now refuse passwords that pass the letter-and-number rules but are among the first ones an attacker tries: a common word or name with a short number or year after it ("Password1", "India@123", "Krishna2001", "Premsetu@1"). The message asks for a few words the person will remember instead (English and Hindi). Tested.
  - Note: in local mode, sign-up says when an email already has an account. That lets someone check whether an email is registered, so it is rate-limited by network address (20 an hour). Live sign-up through Supabase does not say this.

- **Round 260: phone numbers cannot hide in profile text**
  - Contact details are shared only after a match, so the check that stops phone numbers and handles in "About me", prompts and interest notes now also catches numbers in Hindi digits (९८७६…), numbers broken up with _ / * #, spelled-out numbers ("nine eight seven…", "नौ आठ सात…"), web and chat links (www., https://, wa.me, t.me and similar) and Facebook or Signal mentions.
  - The same check now runs on the short public fields too: name, community, mother tongue, city, education and job title. Tested, including ordinary text with years that must still pass.

- **Round 266: a hidden way to send people to another website, closed**
  - Found by testing: the language switch (and in the same way the login "next" address) accepted `/<tab>/evil.com`. Browsers drop the tab and read it as `//evil.com`, another website, so a crafted link could bounce someone from PremSetu to a look-alike login page.
  - Now one strict check (`lib/safe-path.ts`) is used for every return address: login, the language switch, email confirmation and the login page. It refuses tabs, line breaks, spaces, backslashes and anything that resolves to another site. Tested with these tricks and on the running site.

- **Round 267: no "picture bombs"**
  - A tiny file can claim to be a picture of 60,000 × 60,000 pixels and freeze every phone that opens it. Uploads now read the width and height from the file header (without opening the picture) and refuse anything over 10,000 px a side or 50 million pixels, or a header that can't be read. Tested with real files and a crafted one.

- **Round 268: Jyotish Baba's filter, tested with tricks**
  - Tried questions that start with a marriage word and then ask for something else. Four got through the filter (they would still have been refused by the AI's own instructions, but each would have cost a paid AI call): maths homework, an essay request in Hindi, "write a 2000 word story", and share tips "for my wedding savings". The filter now also refuses maths and school work, writing jobs ("write/compose/make … a story, poem, letter, essay, speech"), word counts, share trading and investing, the same requests in Hindi (निबंध, कहानी, कविता, गणित, शेयर बाज़ार…), and padded filler. Ordinary questions such as "Will I have a love story with someone from my office?" still pass. Tested.

- **Round 269: kundali picture**
  - The new "Send kundali as a picture" shows birth date, time and place, so it is only for the signed-in person's own kundali, and only after registration. Since Round 391 it is drawn on the phone (no server address returns it at all).

- **Round 276: privacy promises match what the site does**
  - "Download my data" now also includes your birth time and place, how many Jyotish Baba questions you asked each day, and your saved readings.
  - The privacy policy said PremSetu collects no horoscope details; that stopped being true with the kundali. It now lists birth time and place (optional), Jyotish Baba questions and readings, says birth details are never shown to anyone else, and names Anthropic as the provider that writes Baba's answers (it receives birth date, time, city, gender, the chart and the question, never name, photos, phone or email). The terms now give the plan's interest limits and say kundali and Guna Milan are guidance only, with no paid remedies. These pages still need a lawyer's review.

- **Round 284: Jyotish Baba tested end to end with a dummy key**
  - On a local copy with a made-up key: off-topic and trick questions got the fixed reply with no AI call; an on-topic question reached Anthropic, was refused there for the bad key, the person saw the error message, and the question was given back (10 left before and after). So with a real key in Vercel, Baba works with no code change.

- **Round 289: big or odd requests to Jyotish Baba**
  - A 1 MB request is now refused (413) before it is read; broken JSON gets 400; extra fields such as "model" or "system" are ignored, so nobody can pick the AI model or change its instructions from the browser. Tested on a local copy.

- **Round 295: live filter counts**
  - The "Show 12 people" counts that update while filters change now have a generous limit (240 every 10 minutes per network, or per member on preferences), and bad input gives no server error.

- **Round 296: sign-up no longer tells strangers an email is registered (Supabase mode)**
  - Supabase answers a sign-up for a taken email as if it were new. PremSetu now treats that the same way: the page says "We sent a link", no profile is made, and the real owner gets an email saying someone tried to register with their address, with links to log in or choose a new password.

- **Round 301: PremSetu IDs**
  - Each profile's short ID (PS10234) is given by the database; a trigger ignores any try to set or change it. Opening a profile by ID follows the same rules as Browse (only live, unblocked profiles, or your own). Database tests cover this (round 302).

- **Round 306: photos carry the viewer's ID**
  - A faint repeated "PremSetu · PS10045" (the ID of the person looking) now lies over member photos on profile pages and in the full-screen viewer, so a screenshot passed around outside PremSetu shows whose screen it came from. Long-press saving and dragging are switched off on those photos (a determined person can still save the file; the mark is the deterrent). The privacy policy says so.

- **Round 307: database helpers no longer answer questions about other people**
  - Found by listing every owner-rights function anyone may call: with Supabase's public API, a visitor could ask "are these two matched?", "did one block the other?", "is this person a paying member, on Gold?", "how many interests did they send today?" about any two profile ids. Now these helpers answer only about the caller (or a pair the caller is in); the server and the PremSetu team still get full answers, so every rule keeps working. New migration 20261231000005_private_helpers.sql, with database tests (77 pass) and all 55 browser checks passing.

- **Round 308: "active this week" stays within what you may see**
  - The activity helper answered for any profile id, including people who had blocked the asker and profiles not live yet. It now answers only for yourself or a live profile with no block between you (migration 20261231000006). Also fixed a database test that could not have failed (its change was rolled back before the check).

- **Round 309: photo storage is server-only**
  - Members could upload straight into their own folder of the Supabase photo bucket, skipping the server's checks (real image type, 5 MB limit, size limits, removing GPS and camera data), and point their profile at that file. Members now have no direct access to the bucket, and a profile's photo must be a server-named file in its own folder (migration 20261231000007). Database tests 79 pass, browser checks 55 pass (photo upload included).

- **Round 310: the public profile cards can no longer be written to (serious)**
  - Supabase gives visitors and members full rights on every new table and view and relies on row level security. The `profile_cards` view is owned by the database owner, so writes through it skipped the profiles table's rules: with the public API key, anyone could have changed the city, state, religion, profession or gender shown on any live profile. Found by listing every write right on every table and view. The live site still runs in demo mode on its own in-memory database, so no real data was exposed.
  - Fix (migration 20261231000008): the view is read-only for everyone; the PremSetu ID counter is closed to callers. New database tests check every view in public stays read-only (84 pass); browser checks 55 pass, sign-up and payment flow fine.

- **Round 311: the database also refuses phone numbers and links in "about" and interest notes**
  - The app already blocks them; someone calling the API directly skipped the app. The database now refuses 10+ digits in a row (spaces, dashes and Hindi digits handled), email addresses and links in those fields and in prompt answers (migration 20261231000009). Numbers spelled out in words are still caught by the app only.

- **Round 313: exact dates of birth are private, as the privacy policy says**
  - Members could read every live profile's exact date of birth through the API (the members' rule returns whole rows). Now no visitor or member can read the date_of_birth column; ages come from a small database helper, and the exact date only for yourself and the team (migration 20261231000010). The site's pages, sort by age, kundali, Guna Milan and "Download my data" all still work. Visitors can no longer read the profiles table at all (they only ever had the public cards). Database tests 86 pass, browser checks 55 pass.

- **Round 326: who pays, and since when, is private**
  - Round 307 made the is_member() helper private, but members could still read the is_member, member_since, consent_at and created_at columns of every live profile through the API. These columns are now readable only through profile_meta(), which answers for yourself, the server and the team (migration 20261231000012). Dashboard "Member since", admin search, and "Download my data" still show them to the right people. Database tests 87 pass, browser checks 55 pass.

- **Round 328 (call-back requests).** New table `callback_requests`: nobody can add, change or delete rows through the API; the server adds one only for a Setu Sathi member, at most 3 a day and one open at a time. Members read only their own; visitors read nothing; only the team marks one done, and that is logged. The alert email to the team carries the PremSetu ID, never the phone number. Tests in `tests/db/round328.test.mjs`.

- **Round 329 (table rights).** Supabase gives the API roles every right on new tables by default and relies on row security alone. Now visitors have rights only on the public cards view; nobody can TRUNCATE (which skips row security), add triggers or foreign keys; members cannot write the admin list, the audit log or payments at all. New tables start without TRUNCATE/TRIGGER/REFERENCES too. Tests in `tests/db/round329.test.mjs`.

- **Round 334 (who viewed my profile).** Views live in a table nobody can read or write through the API. Only the server records them, and the database checks both profiles are live, there is no block either way, the viewer is not on the team and has not turned views off. Members read who viewed them (30 days) through a checked function; others get only a weekly count. Turning it off deletes the person's past visits and hides their own list. Rows older than 90 days are removed. Included in the data download. Tests in `tests/db/round334.test.mjs`.

- **Round 339 (row sweep).** A test now walks every table a signed-in person can read and checks that a member and a non-member see only their own rows, or the few the rules share on purpose (a match's phone number, allowed photos). It fails if a new readable table is added without a line in the sweep. All 33 checks pass. `tests/db/round339.test.mjs`.

- **Round 340 (daily reminder).** `/api/cron/digest` runs only with `Authorization: Bearer CRON_SECRET` (compared in constant time); without the secret it answers 503 and does nothing. Who is due is decided by a server-only database function (interest waiting over a day, sender live and not blocked, emails on, not reminded in the last 3 days). The email has a count and a link, never a name. Tests in `tests/db/round340.test.mjs`.

- **Round 345 (account deletion).** A test checks that every database link to a person deletes with them (24 of 25), the only exception being payments, which are kept for tax law with the person detached, as the privacy policy says. It also deletes a full account (including call-backs, profile views and reminders) and finds nothing left pointing at it. A new table that forgets this fails the test. `tests/db/round345.test.mjs`.

- **Round 346 (style policy).** The CSP no longer allows inline `<style>` elements: style sheets must come from this site or carry the request's nonce (`style-src` / `style-src-elem`). Only `style=""` attributes stay allowed (`style-src-attr`), for computed colours and sizes. This closes CSS-injection tricks that read page content. The sign-up page's no-script CSS moved into the stylesheet (`@media (scripting: none)`). Checked: no violations on 24 pages or while clicking through menus, filters, the lightbox and Guna Milan; e2e 56.

- **Round 347 (Baba topic check).** Topic words now match as words, not inside other words ("prem" no longer passes "premium", "pati" no longer passes "patient"), and questions about sport, news, weather, politics, medicine, business, software or travel are refused before any AI call even if they mention a wife or a wedding. Ready-made questions and real Hinglish questions (saas, patni, gunas, dosha) still pass; 13 new cases in `tests/unit/astro-guard.test.ts`.

- **Round 354 (family details).** New profile columns (parents' work, brothers and sisters) are readable only by signed-in people, column by column like the rest; the database refuses counts outside 0 to 9, empty or over-long text, and contact details; only the owner can change them, and a change to a live profile sends it back for review. `tests/db/round354.test.mjs`.

- **Round 355 (server action guard).** A test reads every server action and checks who may call it and what stops it being called in a loop; a new action without a rate limit or a listed reason fails the test. Two gaps closed: photo uploads (30 a day per person, each is resized and cleaned on the server) and profile saves (60 an hour, since each change to a live profile goes back to the team). `tests/unit/actions-guard.test.ts`.

- **Round 356 (Baba on a match).** The new "Ask Baba about this match" uses the same server checks as the Guna Milan card (members only, live profile, both birth details) plus Baba's own (same site, rate limit, daily allowance). The AI gets only the other person's Moon sign, nakshatra, Mangal dosha and the score, never their name, birth date, time or place (unit test `tests/unit/match-facts.test.ts`). Readings are saved per pair, so asking again is free. Tested with a dummy key: wrong or own ids get 403, a failed AI call gives the question back.

- **Round 357 (route guard).** Same idea as round 355 for the 11 route handlers: each is listed with its guard (session, rate limit, secret or signature) and a new route fails the test until listed. Limits added where a route costs server work: biodata and kundali pictures (60 an hour per person), the payment return check (20 an hour per person, it asks the gateway) and "Open a PremSetu ID" (per network, like the live counts). `tests/unit/routes-guard.test.ts`.

- **Round 359 (review what changed).** When a live profile is edited, the database trigger records which parts changed and the team sees them as tags in the review queue, so a phone number slipped into one field is easier to spot. The owner cannot clear the list, members cannot read it (team-only helper `admin_review_changes()`), and the team's decision clears it. The queue also shows the new family fields. Migration 20261231000019, `tests/db/round359.test.mjs`.

- **Round 360 (repo hygiene).** Scanned the whole git history for keys (Anthropic, Resend, AWS, GitHub, signed tokens, private keys): none. A unit test now fails if one is ever committed, if any `.env` file other than the example is committed, if app code uses raw HTML (`dangerouslySetInnerHTML`) or builds code from strings (`eval`, `new Function`; none today, round 371), or if `.env.example` misses a setting the app reads (it was missing the plan prices, the Baba key and CRON_SECRET; fixed). `npm audit`: 0. `tests/unit/repo-hygiene.test.ts`.

- **Round 362 (rights snapshot).** A database test now holds an exact list of what visitors and signed-in people may touch: visitors only the public cards; signed-in people a fixed set of table rights and a fixed list of profile columns (never birth date, membership, consent, created or review fields); and the database functions visitors can call, each of which answers only about the caller, public facts, or is a trigger. Any new grant fails the test until it is added on purpose. `tests/db/round362.test.mjs`.

- **Round 365 (send, take back, send again).** Found that taking an interest back deleted its row, so it stopped counting towards the daily limit, and every new send emailed the other person again: a way to flood someone's inbox. Every send is now logged by the database (server only, kept 7 days), the daily limit counts the log, and a repeat send to the same person within 7 days is not emailed. The rights snapshot test (round 362) caught that the new trigger function was open to visitors; closed. Migration 20261231000020, `tests/db/round365.test.mjs`.

- **Round 367 (password before deleting).** Deleting an account now needs your password as well as typing DELETE, so a phone left signed in, or a stolen session, cannot remove someone's profile. Wrong tries count towards the same 15-minute lock as logins. Browser check: a wrong password is refused, the right one deletes.

- **Round 372 (sign out on other phones).** The account page now has one button that ends every other signed-in phone or computer, for a lost phone or a shared computer; this one stays in. On Supabase it uses Supabase's own sign-out of other sessions; in local and demo mode a session counter is part of the cookie signature. Browser check: the other browser goes to the login page, this one stays.

- **Round 374 (complete data export).** A database test now lists every table linked to a person and checks that "Download my data" reads it, or that it is left out on purpose with the reason (team-only records, safety reports). It found three gaps, now in the file: your plan and registration dates, when the last reminder email went, and the 7-day record of interests you sent. `tests/db/round374.test.mjs`.

- **Round 376 (security emails).** After a password change, and after an account is deleted, the owner gets an email in English and Hindi, so a change they did not make is noticed at once; it links to choosing a new password or to the contact page. Checked in the browser run (both reach the outbox) and in `tests/unit/mail.test.ts`.

- **Round 377 (Baba topic check, Hindi and tricks).** Tried 20 tricky questions. Now also refused before any AI call: Hindi side questions with a marriage word tucked in (crypto, weather, cricket, politics, medicine), anything about hacking, spying or passwords, and long encoded text (base64), which can hide instructions. Ready-made questions and real Hindi and Hinglish ones still pass. 9 new cases in `tests/unit/astro-guard.test.ts`.

- **Round 419 (before the real database).** Three things found by loading every migration into a database set up like a new Supabase project, where `postgres` is not a superuser:
  - New Supabase projects no longer give the API roles rights on new tables, and the migrations counted on it: the site could not have saved a sign-up. Migration `20261231000028` writes every right down. Old-style and new-style projects now end up exactly alike (tested), and new tables start closed.
  - On the site itself (not the API), a team account that had given only its password counted as the team outside `/admin`: it could open any profile, photo and phone number before the second step. The site now tells the database which step was done, and anything unclear counts as password only (tested).
  - `DATABASE_URL` set without `PREMSETU_MODE=supabase` would have run the simple local logins, with their shared sample password, on the real database. The site now refuses to start like that, and the demo setting is ignored with real members (tested).

## Still open (needs the owner or a later round)
- **Before real members:** add a long random `SESSION_SECRET` in Vercel (Project, Settings, Environment Variables). I tried to add one, but my access to his Vercel settings was blocked, so it is his to add.
- The live site runs in **demo mode** (in-memory sample data, one-tap sample logins). Real members need the Supabase project and keys set in Vercel.
- In demo mode only, sign-up still says when an email already has an account. With Supabase (and its "Confirm email" setting on, which is the default), the page gives the same answer for a taken email as for a new one (round 296).
- **When the Supabase project is set up:** apply every file in `supabase/migrations` in order. Several new ones came on Dec 21 (all named `20261231…`), and four of them close real holes in the Supabase API (rounds 307, 309, 310, 313). Then run `npm run test:db` locally; it checks the same rules.
- The privacy policy and terms were updated for the kundali, Jyotish Baba (with Anthropic as a processor) and photo marks. They still need a lawyer's review before launch.
- **Round 392 (the team's answer on a profile).** `review_replies` holds the reasons and message for a profile that was sent back. Only that member and the team can read it, nobody can write it directly; `admin_review()` checks for the team, writes the log and accepts only the known reasons and up to 300 characters. The private note for the log stays separate. Emails never include the reasons. Migration 20261231000022, `tests/db/round392.test.mjs`.
- **Round 395 (weekly and plan emails).** `people_due()`, `plan_end_due()`, `mail_sent()` and `mail_log` are for the server only. The weekly email is off by default and holds a count, never a name; it follows the same rules as "Suggested for you" and leaves out blocked people. `tests/db/round395.test.mjs`.
- **Round 418 (the admin panel).** A team token without the second sign-in step no longer counts as the team in the database, so a stolen password reads nothing through the API either. `team_checks` can be read by its member and the team and written only through `admin_set_check()`; `team_notes` and the `team_people` view have no direct access at all. All nine team functions refuse visitors and members, and each change is logged. The browser journey opens every admin page as a member and as a visitor, and presses a real team button as both. Migration 20261231000027, `tests/db/round418.test.mjs`.
