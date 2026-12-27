# CLAUDE.md: PremSetu v2 (`premsetu/web`)

Rebuild of PremSetu on the Guild Press / BeyondWay stack. Lives on branch
`rebuild/next-supabase`. The v1 app (`../client`, `../server`) is untouched and is
still what `main` deploys; its MongoDB Atlas cluster no longer exists.

## Stack
Next.js 16 (App Router, TS strict) · React 19 · Tailwind v4 · Zod 4 · Postgres with
row-level security (Supabase in production) · `pg` for all queries · Cashfree behind
a payment adapter (mock gateway until keys exist) · lucide-react icons.

## Run it
```bash
npm run dev:local     # embedded Postgres (.localdb/, port 54329) + next dev on :3000
npm run start:local   # same, with the production build (run `npx next build` first)
```
`npm run start:demo` runs the build with the **demo database** (`DATABASE_URL=pglite`, `PREMSETU_DEMO=1`):
Postgres in WebAssembly inside the server process, built from the same migrations + seed at start, same
roles and RLS, in memory only (resets on restart). This is what the public Vercel demo runs. It shows a
demo notice and one-tap sample logins (`demoSignIn`, refused unless PREMSETU_DEMO=1 in local mode).
First run creates the database from `supabase/migrations` + `supabase/seed.sql`.
Delete `.localdb/` to start from the seed again. All seeded logins use the password
`PremSetu@123`: `admin@premsetu.test`, `rohan@…` (member, matched with aditi), `aditi@…`,
`arjun@…`, `sneha@…` and others in the seed. One server at a time: the laptop has little RAM.

## Checks (all must pass before a commit)
On Linux, run unit tests as `node --import ./tests/unit/register.mjs --test 'tests/unit/*.test.ts'` (folder form is Windows-only), and run Postgres tests as a non-root user.
```bash
npx tsc --noEmit && npx eslint . && npm test && npm run test:db && npx next build
npm run test:e2e      # needs start:local running; screenshots in shots/
```
- No Chrome on the build machine: push to the branch `wip` and GitHub Actions runs the journey and photographs every page and email in
  8 looks, two of them hard on purpose: `large` (360px, big letters, Hindi) and `long` (360px, big letters, the longest names) (`tests/e2e/gallery.mjs`, with axe, sideways scroll "sticks out of its card" and "words wider than their box" checks). Pictures land on `ci-shots-gallery`, `ci-shots-gallery-more` (tablet, Hindi and the two hard looks) and `ci-shots-journey`.
- `tests/db/`: 198 RLS tests against a real Postgres (the security model lives here).
- `tests/unit/`: validation, helpers, mock signature (`hooks.mjs` lets node load the TS libs).
- `tests/e2e/run.mjs`: 76 checks (run it against start:local or start:demo) in headless Chrome through the whole journey, plus an axe scan.

- Kundali, gunas and manglik show only where a family uses them: `usesKundali(religion, hasBirth)` in `lib/faith.ts` (Hindu and Jain, or anyone who added
  birth details). Check it before any new kundali link, filter or question. Mangal dosha is one answer per person (`mangalOf`) in one wording (`mangalPair`).
- The tick is earned: `CheckedTick` (`components/checks-line.tsx`) shows it only when `is_checked()` says all four team checks are done (migration 29). Never draw it by hand.
- Ages start from `ageWindow()` (`lib/age-window.ts`) until the person saves a range; `/browse?minAge=18&maxAge=80` is everyone.
- `lib/family.ts` + `app/f/[token]`: "Ask the family", the one page someone without an account can answer on. It shows public card facts only; answers go in
  through the service role after the token is checked. `lib/talk.ts`: "What to talk about first" on a match's page, pure rules, no AI.

## How security works (do not weaken)
- **The database decides who sees what.** Every query runs in `lib/db.ts` inside a
  transaction that sets the role (`anon` / `authenticated` + `request.jwt.claim.sub`),
  exactly like Supabase's PostgREST, so the same RLS policies apply locally and live.
  `asService` (service_role) is only for: creating a profile at sign-up, payments,
  and the photo path lookup after RLS already allowed the profile.
- Signed-out visitors and non-members get the `profile_cards` view only (first name,
  age, city, state, religion, work). Members see approved full profiles.
- Phone numbers are in `profile_contacts`: owner, admins, and **matched** members only.
- A trigger (`profiles_guard`) stops users changing status/membership themselves; any
  edit to a live profile sends it back to review.
- Legal age is enforced in the DB check and in Zod: men 21+, women 18+.
- Membership is granted **only** by `complete_payment()`, called after a signature-verified
  webhook or a server-to-gateway order check (`/api/payments/return`), or by an admin confirming
  a UPI claim through `admin_review_upi()` or recording cash with `admin_record_payment()` (both logged
  with the admin's id). Never from the browser. `admin_refund_payment()` takes back what one payment bought.
- Pay by UPI directly (`UPI_ID` set): the member's UTR claim is written by the server (`recordUpiClaim`,
  service role, server's price). DB rules: UTR is 12 digits, backs one payment (`payments_utr_once`,
  freed by a refusal), one open claim per person (`payments_one_open_upi`). Confirm emails the member;
  `ADMIN_EMAIL` gets an alert per claim. Gateway payments email the member too (`applyVerifiedPayment`).
- Photos are private: `/api/photo/[id]` asks the DB (as the viewer) first.
- Admin = row in `admin_users` + (Supabase mode) TOTP two-step sign-in (AAL2). `asUser` tells the database the sign-in level (`signInLevel`), so a team
  account with only its password is an ordinary person on every page; `Viewer.isAdmin` only means "on the team's list" and opens the way to `/admin/mfa`. Every admin
  action is written to the append-only `audit_log`.
- The admin panel is `app/admin` (Today, People, Money, Log), reading through `lib/team.ts`. Every page and
  action calls `requireAdmin()` first, and every database function behind it checks `is_admin()` again, which on
  Supabase also needs the second sign-in step (`second_step_ok()`). The open demo team account never sees the
  contact details of a real sign-up (`team_sees_contact()`, overridden in `demo-seed.sql`).
- "About" text may not contain phone numbers, emails or handles (`hasContactDetails`).
- Blocks hide two people from each other in every policy and in `profile_cards` (`is_blocked`);
  a block deletes interests between them. Interests are capped at 20 a day (`interests_sent_today`).
- Login: 5 wrong passwords per email in 15 minutes locks that email (`login_failures`, keyed by a
  SHA-256 of the email, reachable only through `login_allowed`/`note_login` as service_role).
- Column privileges on `interests`: users may insert only (from_id, to_id, note) and update only
  (status, responded_at). Same for reports, blocks, shortlist. Any new user-writable table needs
  column grants too: RLS checks rows, not columns.
- `profiles.photo_path` must be in the profile's own folder (DB check); `deletePhoto(path, ownerId)` and
  the photo route check it again.
- Photo rule: `photo_visible(pid)` (all members, or only matches if `photo_visibility = 'matches'`). Every photo
  path goes through it: `photoPathFor`, `photo_shown` in card queries, `photo_ok` on profiles. `profiles_guard` ignores
  `photo_visibility` so the setting never sends a live profile back to review.
- More photos: `profile_photos` (max 4, own folder, insert path / delete only). Read policy = owner, admin, or
  `photo_visible` + profile readable. Adding one to a live profile sends it to review (definer trigger).
  `photoPathFor(viewer, id, photoId)` serves them; delete their files with the account.
- Activity: `activity` table (date only, no grants); written by `touch_active()` in `getViewer`, read only as
  `active_days(pid)` (0–14, members only). Never put activity on `profiles` (the guard would send profiles to review).
- Emails (`lib/notify.ts`): sent with `after()` so they never block or break an action; read the other person's email
  as service role only to send. Content is public-card facts only (`lib/mail-text.ts`): never phone, note or photo.
  `MAIL_PROVIDER=outbox` writes `.local-outbox/mail.jsonl` (e2e reads it); `resend` sends for real.
- "Download my data" (`/api/my-data`, `myDataExport`): runs as the person, so RLS bounds it. Other people by id +
  card first name only; never notes others wrote. Add every new table that holds a person's data to it.
- Prompts: `profiles.prompts` jsonb, checked by `prompts_ok()` (max 3, fixed question ids = `PROMPT_IDS` in
  `lib/fields.ts`, 1–200 chars, no extra keys). On profiles, so review, RLS and the export cover them; never in `profile_cards`.
  Answers are checked with `hasContactDetails` like "about".
- Forgotten password: `/forgot` never says whether an email has an account; 5 requests per email per 15 min
  (`login_allowed`/`note_login`, key `reset:<email>`). Local mode: stateless link token `<uid>.<exp>.<HMAC>` whose
  signature covers a hash of the current password hash, so it works once and for 1 hour; no table. Supabase mode:
  Supabase's own email; its links land on `/auth/confirm` (code or token_hash → session → `next`). Demo: no emails.
- Sessions (local mode): cookie `<uid>.<exp>.<HMAC>`; the HMAC covers a fingerprint of the password hash, so a password
  change or reset signs out every other browser (the browser that changed it gets a fresh cookie). Supabase mode calls
  `signOut({ scope: "others" })`. Change password (/me/account) needs the current one and shares the login lockout.
- Shortlist rows are private; you can only save profiles whose card you can see and whose gender you seek.

## Conventions
- Warm, modern, photo-first design for a millennial audience (Round 20 on): blush page, white cards with
  soft shadows, pill buttons, Rozha One (headings, `font-display`, one weight, 1.25rem and up; it has English and Hindi), Tiro (`font-words`, only for people's own words) + Plus Jakarta Sans (body) via `next/font`,
  rose `#b0164f` for actions and the logo's rose-to-saffron gradient (`bg-brand`, `text-brand`) for brand
  moments only. Facts first, WCAG AA (never orange for small text). Tokens and component classes
  (`.card`, `.card-hover`, `.btn-*`, `.chip`, `.badge-*`, `.eyebrow`) live in `app/globals.css`.
- Dark mode: tokens in `globals.css` (the dark block appears twice, explicit Dark and Auto on a dark system: keep both
  copies identical). Use tokens, never fixed hex for text; filled rose surfaces use `--color-action` (`bg-rose`, `.btn-primary`),
  rose text stays `text-rose` (light pink in dark). The `theme` cookie (auto/light/dark) sets `data-theme` on `<html>` server-side.
- Page transitions: `app/template.tsx` wraps each page in React `<ViewTransition>` (CSS at the end of `globals.css`); a
  card photo and the profile photo share the name `ph-<id>` (never render the same person's card twice on one page with
  `morph` on). Clicks during the ~0.3s transition are swallowed, so e2e `clickButton` waits for it (`transitionsDone`).
- Photo uploads: `PhotoPicker` crops to 4:5 in the browser and swaps the file for a 960×1200 JPEG (no EXIF, well under 1 MB).
  Server actions accept 6 MB (`next.config.ts`) so the no-JavaScript path still works; `savePhoto` keeps its 5 MB check.
- People without a visible photo get `<Portrait>` (one of six cloth prints in one of six quiet tones + initials, the same per id; `.cloth` in `globals.css`); every person
  in a list uses one component (`SuggestionCard`, wrapped by `ProfileCard`): a photo card for members, a short row led by the
  name for anyone who sees no photos. Lists lay out with `peopleGrid()`.
- First profile: `/me/start`, one question to a screen (`lib/start-steps.ts` says which fields each screen owns), for `draft` profiles only; later changes go
  through `/me/edit`. A field the team needs goes in `STEP_NEEDS` too. Heights are shown in feet and inches (`lib/heights.ts`), kept in cm. A known town
  fills in its state (`stateOf`). The "first draft" text (`lib/about-draft.ts`) only repeats the family's answers.
- "Suggested for you" is ordered by `lib/rank.ts` (fit both ways, shared facts, photo, activity, not opened yet, a daily shuffle).
  It reads the other person's wishes on the server only and never shows them.
- Phones and tablets (below `lg`, 1024px), signed in: the app-style bottom tab bar (`components/bottom-nav.tsx`); the header uses the compact menu there too.
- Imagery: the demo's sample people have illustrated portraits (`scripts/art/portraits.mjs` → `supabase/demo-photos/`,
  set by `demo-seed.sql`, served by `readPhoto` in demo mode only, through the normal photo rules). Never a real person's
  photo as a sample member. Every image's source goes in `CREDITS.md`. Avoid gradient blobs, sparkle badges and emoji.
- Pictures drawn in code: `scripts/art/` (`kit`, `bust`, `scene`, `vignettes`, `portraits`) → `node scripts/art/build.mjs [name prefix]`
  writes `public/art/scenes/*.webp` (site) and `public/art/mail/*.png` (emails); `node scripts/art/share.mjs` writes the fixed link
  previews (`app/**/opengraph-image.jpg`, under 100 KB: WhatsApp skips heavy ones). Use them through `<Mark name>` (round picture),
  `<PageHero>` (public pages), `<MeHead>` (My PremSetu pages), `<EmptyState art>` and `<ClosingPanel>`; `.night-panel` is the dark kundali look.
- Biodata and kundali pictures are drawn on the person's phone on one shared sheet (`app/me/paper.ts`), never on the server: the
  phone joins Hindi letters correctly and nothing leaves it until shared. The owner's own photo comes as bytes (`/api/photo/[id]?own=1`).
- Emails: `lib/mail-text.ts`, all through `letter()` (one heading, one button, Hindi underneath, tables and inline styles). No reasons,
  phone numbers or full names in any email. The daily job is `sendDaily()` in `lib/notify.ts`.
- Free-text words with known translations: `lib/words.ts` (cities, work) and `lib/tongues.ts` (languages): `clean…()` on save, `…Text(lang, x)` to show.
- What we promise about checks follows `BUSINESS.idChecks` (`lib/business.ts`): change the switch, never the copy on one page.
- Public pages: Home shows the product (`ExampleRishta`, `BiodataTeaser`, `KundaliTeaser`: invented people, and they say so). `FamilyAsks` answers the four
  questions every family has; its chat look is `.chat`, `.chat-in`, `.chat-out`. The answer about checks follows `BUSINESS.idChecks`.
- After a match: `RishtaSteps` draws the bridge (`Setu`, `setuSpans(n)`: spans grow from both sides, the middle one last). The ticks live on the
  phone only (`ps-rishta-<id>`), so nothing on the server may depend on them. The last step shows `finish` (close your own profile).
- `NextPick` and `PassButton` (`components/hide-person.tsx`) skip and set people aside, on the phone only (`ps_hide_<viewer>`).
- `openedIds()` and `?fresh=1`: who this member has opened, from `profile_views`; empty for people who keep visits private.
- An edited or hidden profile leaves `profile_cards`, so any list of matches must also show `awayPeople(uid, "match")` (the sent and saved lists have `AwayNote`), or a person vanishes without a word.
  `components/story.tsx` holds the blocks of `/how-it-works` and `/verified` (copy keys `st.*`). No member data on any of them.
  Prices always come from `pricePaise()`, never typed into a sentence.
- Plain English copy, short sentences. Legal pages keep their full formal text.
- All-community positioning: never single out a caste, religion or region.
- Forms: `useActionState` + server action + Zod; use `useFormKey(state)` on any form with
  `<select>`s (React 19 resets selects after an action otherwise).
- Never `String.replace` with replacement strings when patching files from scripts.
- Every `.grid` defaults to one shrinkable column (`minmax(0,1fr)`, base layer in `globals.css`), so long words or
  no-wrap rows cannot push a page wider than a 360px phone. Use `btn-wrap` on buttons with long labels.
- No root `loading.tsx`: it makes `notFound()` answer 200. Put loading states on pages that cannot 404.
- **A migration that adds a table must grant every right the site needs on it**, to `service_role` too: nothing is given by itself, here or on Supabase
  (`20261231000028`; `tests/db/round419.test.mjs` fails if the server is left out). New functions: `revoke … from public, anon` and grant on purpose.
- New migrations go in `supabase/migrations/`; `dev:local` applies unapplied ones on start.

## Going live (not done yet)
1. A Supabase project (free plan is full: guild-press + beyondway) → apply migrations +
   seed admin only, set `PREMSETU_MODE=supabase` and the Supabase keys.
2. Cashfree → `PAYMENT_PROVIDER=cashfree`, `CASHFREE_*` keys, webhook URL
   `<site>/api/payments/webhook/cashfree`. The app refuses the mock gateway in production.
   UPI direct: `UPI_ID`, `UPI_PAYEE`, `ADMIN_EMAIL` (works with or without Cashfree; `none` = UPI only).
   In Supabase → Authentication → URL configuration: Site URL = the live site, and add `<site>/auth/confirm` to
   Redirect URLs (sign-up confirmation and password reset links come back there).
3. Vercel project `premsetu-web`: Root Directory **`web`** (the folder inside the repo). `web/vercel.json` pins
   framework, install, build, output directory (`.next`) and region. Lawyer review of the legal pages.
   **Zero-setup demo:** on Vercel (`VERCEL` set) with no `DATABASE_URL` and not Supabase mode, `lib/env.ts` turns on
   demo mode by itself (`pglite`, `PREMSETU_DEMO=1`, a public demo session secret) and `siteUrl()` uses the Vercel
   address. Setting `DATABASE_URL` or `PREMSETU_MODE=supabase` switches all of that off. Locally nothing changes.

## Language (Hindi)
- All interface text for translated pages lives in `lib/i18n-dict.ts` (`en` and `hi`; TypeScript makes
  every Hindi key required). Server: `const t = await getT()` from `lib/i18n.ts`. Client forms take a
  `lang` prop and call `translator(lang)`. The `lang` cookie is set by `setLangAction`.
- Legal pages stay English only. Plain spoken Hindi, not Sanskritised words.
- Option labels: `optLabel(t, value)` (keys `opt.<db value>`), `relLabel` for religions, `month.<n>`.
  Profile facts: `heightText`, `incomeText`, `managedText`. Missing fields come back as column names (`miss.<col>`).
- Messages from Zod and actions stay English in code; `out()` in `app/actions.ts` runs them through
  `localise()`. Add every new message to the `msg.`/`err.` keys or `tests/unit/i18n.test.ts` fails.
